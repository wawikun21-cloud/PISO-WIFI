// Database side of the coin slot: coin rates and saving a paid session.
const pool = require("../config/database")
const { getClientMac, allowClient } = require("./gateway")

const DEFAULT_RATES = { 1: 600, 5: 3600, 10: 7200, 20: 18000 }
const COIN_VALUES = [1, 5, 10, 20]
const RATES_TTL_MS = 30000

let cachedRates = null
let cachedAt = 0

// Seconds per coin, read from the admin's coin_denominations. Any coin the
// admin has not configured (or turned off) is not given a fallback if the table
// has rows; the defaults only apply when the table cannot be read or is empty.
async function getRates() {
  if (cachedRates && Date.now() - cachedAt < RATES_TTL_MS) return cachedRates
  try {
    const [rows] = await pool.execute(
      "SELECT value_cents, duration_seconds FROM coin_denominations WHERE is_active = TRUE",
    )
    if (rows.length > 0) {
      const rates = { 1: 0, 5: 0, 10: 0, 20: 0 }
      for (const row of rows) {
        const pesos = row.value_cents / 100
        if (COIN_VALUES.includes(pesos)) rates[pesos] = Number(row.duration_seconds)
      }
      cachedRates = rates
      cachedAt = Date.now()
      return rates
    }
  } catch (error) {
    console.error("[CoinSlot] Could not read coin rates, using defaults:", error.message)
  }
  return { ...DEFAULT_RATES }
}

function clearRatesCache() {
  cachedRates = null
  cachedAt = 0
}

function toSqlDate(date) {
  return date.toISOString().slice(0, 19).replace("T", " ")
}

// Saves a paid coin session and opens internet access for the client.
// Returns { ok: false, reason } if the client's MAC cannot be found, so the
// caller can keep the coins instead of losing them.
async function recordCoinPurchase({ sessionRef, clientIp, breakdown, totalPesos, totalSeconds }) {
  const clientMac = await getClientMac(clientIp)
  if (!clientMac) return { ok: false, reason: "no_mac" }

  const connection = await pool.getConnection()
  let started = false
  try {
    await connection.beginTransaction()
    started = true
    const now = new Date()
    const nowSql = toSqlDate(now)

    const [active] = await connection.execute(
      `SELECT expires_at FROM wifi_sessions
       WHERE client_mac = ? AND status = 'active' AND expires_at > ?
       ORDER BY expires_at DESC LIMIT 1 FOR UPDATE`,
      [clientMac, nowSql],
    )
    const startFrom = active.length ? new Date(active[0].expires_at).getTime() : now.getTime()
    const expiresAt = new Date(startFrom + totalSeconds * 1000)

    const [session] = await connection.execute(
      `INSERT INTO wifi_sessions
       (coupon_id, client_mac, client_ip, status, started_at, expires_at)
       VALUES (NULL, ?, ?, 'active', ?, ?)`,
      [clientMac, clientIp, nowSql, toSqlDate(expiresAt)],
    )
    await connection.execute(
      `INSERT INTO coin_transactions
       (session_ref, wifi_session_id, client_mac, client_ip, total_pesos, total_seconds,
        coins_1, coins_5, coins_10, coins_20)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionRef, session.insertId, clientMac, clientIp, totalPesos, totalSeconds,
        breakdown[1] || 0, breakdown[5] || 0, breakdown[10] || 0, breakdown[20] || 0,
      ],
    )
    await connection.commit()
    started = false

    try {
      await allowClient(clientMac, Math.ceil((expiresAt.getTime() - Date.now()) / 1000))
    } catch (gatewayError) {
      // gatewaySync re-applies active sessions every 15 seconds.
      console.error("Granting access failed:", gatewayError.message)
    }
    return { ok: true, clientMac, expiresAt, wifiSessionId: session.insertId }
  } catch (error) {
    if (started) await connection.rollback().catch(() => {})
    throw error
  } finally {
    connection.release()
  }
}

module.exports = { DEFAULT_RATES, COIN_VALUES, getRates, clearRatesCache, recordCoinPurchase }
