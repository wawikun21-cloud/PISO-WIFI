const net = require("node:net")
const {
  DEFAULT_RATES,
  COIN_VALUES,
  getRates,
  recordCoinPurchase,
} = require("../services/coinSessionService")

const SESSION_TIMEOUT_MS = 30000
const RESULT_TTL_MS = 120000

function emptyBreakdown() {
  return { 1: 0, 5: 0, 10: 0, 20: 0 }
}

function newState() {
  return {
    isActive: false,           // session exists
    accepting: false,          // acceptor enabled (hardware should respect this)
    finalizing: false,         // saving to the database right now
    pulseCount: 0,             // total pesos inserted this session
    coinBreakdown: emptyBreakdown(),
    rates: { ...DEFAULT_RATES }, // seconds per coin, fixed when the session starts
    sessionId: null,
    lastUpdate: Date.now(),
    // Multi-user lock fields
    lockedBy: null,            // client identifier (hash of IP + user agent)
    lockedByIp: null,          // used to find the client's MAC when saving
    lockExpiresAt: null,       // timestamp when 30s lock expires
    timeoutTimer: null,        // setTimeout reference for auto-finish
  }
}

// In-memory coin slot state with multi-user lock and 30s inactivity timeout
let coinSlotState = newState()

// Result of the last finished session per client, so a client whose session
// was finished by the timer can still see what it got.
const lastResults = new Map()

// Generate client identifier from request
function getClientId(req) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown"
  const ua = req.get("user-agent") || ""
  // Simple hash of IP + UA for client identification
  let hash = 0
  const str = ip + ua
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(36)
}

// Compute duration from coin breakdown. `rates` is seconds per coin value.
function computeDurationFromPulses(breakdown, rates = DEFAULT_RATES) {
  let total = 0
  for (const [value, count] of Object.entries(breakdown)) {
    if (rates[value]) {
      total += rates[value] * count
    }
  }
  return total
}

// Format duration as HH:MM:SS
function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600).toString().padStart(2, "0")
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0")
  const secs = (seconds % 60).toString().padStart(2, "0")
  return `${hrs}:${mins}:${secs}`
}

// Clear any existing timeout timer
function clearTimeoutTimer() {
  if (coinSlotState.timeoutTimer) {
    clearTimeout(coinSlotState.timeoutTimer)
    coinSlotState.timeoutTimer = null
  }
}

// Start the 30-second inactivity timer. When it fires, a session that has
// coins is finished and paid out; an empty one is just closed. Coins that were
// paid for are never thrown away.
function startTimeoutTimer() {
  clearTimeoutTimer()
  coinSlotState.lockExpiresAt = Date.now() + SESSION_TIMEOUT_MS
  coinSlotState.timeoutTimer = setTimeout(async () => {
    coinSlotState.timeoutTimer = null
    if (coinSlotState.pulseCount > 0) {
      console.log("[CoinSlot] 30s with no coin, finishing session with the coins inserted")
      const result = await finishSession()
      if (!result.ok && coinSlotState.isActive) {
        // Could not save (e.g. database down). Keep the coins and try again.
        startTimeoutTimer()
      }
    } else {
      console.log("[CoinSlot] 30s timeout reached, closing empty session")
      cancelSessionInternal()
    }
  }, SESSION_TIMEOUT_MS)
  coinSlotState.timeoutTimer.unref?.()
}

// Reset timeout timer to 30 seconds from now
function resetTimeoutTimer() {
  startTimeoutTimer()
}

// Internal session cancellation (empty sessions only)
function cancelSessionInternal() {
  clearTimeoutTimer()
  coinSlotState = newState()
}

// Check if lock is expired
function isLockExpired() {
  return coinSlotState.lockExpiresAt && Date.now() > coinSlotState.lockExpiresAt
}

// Check if current client owns the lock
function ownsLock(clientId) {
  return coinSlotState.lockedBy === clientId && coinSlotState.isActive
}

// Get time remaining on lock (in seconds)
function getTimeRemaining() {
  if (!coinSlotState.lockExpiresAt) return 0
  const remaining = Math.max(0, Math.ceil((coinSlotState.lockExpiresAt - Date.now()) / 1000))
  return remaining
}

// Credit one coin to the active session. Called by the GPIO pulse reader (and
// by the local test endpoint). The coin belongs to whoever holds the lock.
function registerCoin(value, source = "hardware") {
  if (!COIN_VALUES.includes(value)) {
    return { ok: false, reason: "invalid_value" }
  }
  if (!coinSlotState.isActive || !coinSlotState.accepting || coinSlotState.finalizing) {
    console.warn(`[CoinSlot] P${value} coin (${source}) ignored: no session is accepting coins`)
    return { ok: false, reason: "not_accepting" }
  }

  coinSlotState.pulseCount += value
  coinSlotState.coinBreakdown[value] = (coinSlotState.coinBreakdown[value] || 0) + 1
  coinSlotState.lastUpdate = Date.now()
  // Reset timeout timer on each coin insert
  resetTimeoutTimer()
  console.log(`[CoinSlot] P${value} coin (${source}); total P${coinSlotState.pulseCount}`)
  return { ok: true }
}

// Saves the session, opens access and clears the state. Used by the Done
// Paying button and by the inactivity timer. If saving fails the coins stay in
// the session so nothing paid is lost.
async function finishSession() {
  const state = coinSlotState
  if (!state.isActive || state.finalizing) return { ok: false, reason: "busy" }
  if (state.pulseCount === 0) return { ok: false, reason: "no_coins" }

  state.finalizing = true
  state.accepting = false
  clearTimeoutTimer()

  const breakdown = { ...state.coinBreakdown }
  const totalPesos = state.pulseCount
  const totalSeconds = computeDurationFromPulses(breakdown, state.rates)
  const clientId = state.lockedBy

  try {
    const saved = await recordCoinPurchase({
      sessionRef: state.sessionId,
      clientIp: state.lockedByIp,
      breakdown,
      totalPesos,
      totalSeconds,
    })
    if (!saved.ok) {
      state.finalizing = false
      state.accepting = true
      return { ok: false, reason: saved.reason }
    }

    const result = {
      sessionId: state.sessionId,
      totalPesos,
      coinBreakdown: Object.entries(breakdown)
        .filter(([, count]) => count > 0)
        .map(([value, quantity]) => ({ valuePesos: Number(value), quantity })),
      totalDuration: totalSeconds,
      formattedDuration: formatDuration(totalSeconds),
      expiresAt: saved.expiresAt.toISOString(),
      finishedAt: Date.now(),
    }
    lastResults.set(clientId, result)
    coinSlotState = newState()
    return { ok: true, result }
  } catch (error) {
    console.error("[CoinSlot] Saving the coin session failed:", error.message)
    state.finalizing = false
    state.accepting = true
    return { ok: false, reason: "error" }
  }
}

function recentResultFor(clientId) {
  const result = lastResults.get(clientId)
  if (!result) return null
  if (Date.now() - result.finishedAt > RESULT_TTL_MS) {
    lastResults.delete(clientId)
    return null
  }
  return result
}

async function getCoinSlotStatus(req, res) {
  const clientId = getClientId(req)
  const duration = computeDurationFromPulses(coinSlotState.coinBreakdown, coinSlotState.rates)
  const timeRemaining = getTimeRemaining()
  const isLockedByMe = ownsLock(clientId)
  const isLocked = coinSlotState.lockedBy !== null && coinSlotState.isActive
  const rates = coinSlotState.isActive ? coinSlotState.rates : await getRates()

  res.set("Cache-Control", "no-store")
  return res.json({
    success: true,
    isActive: coinSlotState.isActive,
    accepting: coinSlotState.accepting,
    pulseCount: coinSlotState.pulseCount,
    totalPesos: coinSlotState.pulseCount,
    coinBreakdown: coinSlotState.coinBreakdown,
    rates,
    totalDuration: duration,
    formattedDuration: formatDuration(duration),
    sessionId: coinSlotState.sessionId,
    lastUpdate: coinSlotState.lastUpdate,
    // Multi-user lock info
    lockedBy: coinSlotState.lockedBy,
    lockExpiresAt: coinSlotState.lockExpiresAt ? new Date(coinSlotState.lockExpiresAt).toISOString() : null,
    timeRemaining,
    isLockedByCurrentClient: isLockedByMe,
    isLocked,
    lastResult: recentResultFor(clientId),
  })
}

async function startCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if already locked by another client
  if (coinSlotState.lockedBy && coinSlotState.lockedBy !== clientId) {
    if (!isLockExpired()) {
      return res.status(409).json({
        success: false,
        lockAcquired: false,
        message: "Another user is inserting coins",
        lockedBy: coinSlotState.lockedBy,
        timeRemaining: getTimeRemaining(),
      })
    } else if (coinSlotState.pulseCount > 0 || coinSlotState.finalizing) {
      // The previous user's coins are still being paid out. Do not discard them.
      return res.status(409).json({
        success: false,
        lockAcquired: false,
        message: "Another user is inserting coins",
        lockedBy: coinSlotState.lockedBy,
        timeRemaining: 0,
      })
    } else {
      // Lock expired, clear it
      cancelSessionInternal()
    }
  }

  // If same client trying to start again, allow (re-acquire)
  if (coinSlotState.lockedBy === clientId && coinSlotState.isActive) {
    // Reset timer
    startTimeoutTimer()
    return res.json({
      success: true,
      lockAcquired: true,
      message: "Session re-acquired. Insert coins.",
      sessionId: coinSlotState.sessionId,
      timeRemaining: getTimeRemaining(),
      lockExpiresAt: new Date(coinSlotState.lockExpiresAt).toISOString(),
    })
  }

  // Start new session and acquire lock. The rates are fixed now so the price
  // cannot change while the customer is inserting coins.
  const rates = await getRates()
  // Another request may have taken the lock while the rates were loading.
  if (coinSlotState.lockedBy && coinSlotState.lockedBy !== clientId) {
    return res.status(409).json({
      success: false,
      lockAcquired: false,
      message: "Another user is inserting coins",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }
  coinSlotState = {
    ...newState(),
    isActive: true,
    accepting: true,
    rates,
    sessionId: `session_${Date.now()}`,
    lockedBy: clientId,
    lockedByIp: req.socket?.remoteAddress || null,
  }
  lastResults.delete(clientId)

  startTimeoutTimer()

  return res.json({
    success: true,
    lockAcquired: true,
    message: "Coin session started. Insert coins.",
    sessionId: coinSlotState.sessionId,
    timeRemaining: getTimeRemaining(),
    lockExpiresAt: new Date(coinSlotState.lockExpiresAt).toISOString(),
  })
}

// Test / manual coin endpoint. The real coin acceptor is read from GPIO, so
// this is only reachable from the Pi itself (or when COIN_SIMULATE=true), and
// it credits the active session regardless of which phone holds the lock.
function requireInsertAccess(req, res, next) {
  const remote = req.socket?.remoteAddress || ""
  const isLocal = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1"
  if (isLocal || process.env.COIN_SIMULATE === "true") return next()
  return res.status(403).json({
    success: false,
    message: "Coins are detected by the coin acceptor only.",
  })
}

async function insertCoin(req, res) {
  const { value } = req.body || {}

  // Validate coin value
  if (!COIN_VALUES.includes(value)) {
    return res.status(400).json({ success: false, message: "Invalid coin value" })
  }

  const credited = registerCoin(value, "manual")
  if (!credited.ok) {
    return res.status(400).json({ success: false, message: "No session is accepting coins. Press Insert Coin first." })
  }

  const duration = computeDurationFromPulses(coinSlotState.coinBreakdown, coinSlotState.rates)
  return res.json({
    success: true,
    message: `₱${value} coin inserted`,
    pulseCount: coinSlotState.pulseCount,
    coinBreakdown: coinSlotState.coinBreakdown,
    totalDuration: duration,
    formattedDuration: formatDuration(duration),
    timeRemaining: getTimeRemaining(),
  })
}

async function finalizeCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if session is active
  if (!coinSlotState.isActive) {
    // The timer may already have finished this session for the customer.
    const done = recentResultFor(clientId)
    if (done) {
      return res.json({ success: true, message: "Access granted!", ...done })
    }
    return res.status(400).json({ success: false, message: "No active coin session" })
  }

  // Check if lock is owned by current client
  if (!ownsLock(clientId)) {
    return res.status(403).json({
      success: false,
      message: "Session locked by another user",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }

  if (coinSlotState.pulseCount === 0) {
    return res.status(400).json({ success: false, message: "No coins inserted. Please insert coins first." })
  }

  const outcome = await finishSession()
  if (!outcome.ok) {
    if (outcome.reason === "busy") {
      // The timer got there first.
      const done = recentResultFor(clientId)
      if (done) return res.json({ success: true, message: "Access granted!", ...done })
    }
    const message =
      outcome.reason === "no_mac"
        ? "Connect to the Wi-Fi network, then try again. Your coins are kept."
        : "Unable to save your coins right now. Please try again."
    return res.status(outcome.reason === "no_mac" ? 400 : 500).json({ success: false, message })
  }

  return res.json({
    success: true,
    message: "Access granted!",
    ...outcome.result,
  })
}

async function cancelCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if session is active
  if (!coinSlotState.isActive) {
    return res.status(400).json({ success: false, message: "No active coin session" })
  }

  // Check if lock is owned by current client (or allow force cancel if lock expired)
  if (!ownsLock(clientId) && !isLockExpired()) {
    return res.status(403).json({
      success: false,
      message: "Session locked by another user",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }

  // Coins are already paid. Cancelling would throw the money away.
  if (coinSlotState.pulseCount > 0 || coinSlotState.finalizing) {
    return res.status(409).json({
      success: false,
      message: "Coins were already inserted. Press DONE PAYING to get your time.",
    })
  }

  cancelSessionInternal()

  return res.json({
    success: true,
    message: "Session cancelled",
  })
}

// The Orange Pi connects directly to clients, so the socket address is authoritative.
function findClientIp(req) {
  const remoteAddress = req.socket?.remoteAddress
  if (typeof remoteAddress !== "string") {
    return null
  }

  if (net.isIP(remoteAddress) === 4) {
    return remoteAddress
  }

  const mappedAddress = /^::ffff:(.+)$/i.exec(remoteAddress)
  if (mappedAddress && net.isIP(mappedAddress[1]) === 4) {
    return mappedAddress[1]
  }

  return net.isIP(remoteAddress) ? remoteAddress : null
}

function isAllowedClientIp(clientIp) {
  if (net.isIP(clientIp) !== 4) {
    return false
  }

  const [first, second, third] = clientIp.split(".").map(Number)
  return first === 10 && second === 0 && third === 0
}

function checkIp(req, res) {
  const clientIp = findClientIp(req)
  const allowed = isAllowedClientIp(clientIp)
  const message = allowed
    ? "Connected to Pisowifi network"
    : clientIp
    ? "Not connected to PisoWiFi network (client IP is outside 10.0.0.0/24)"
    : "Unable to determine a valid client IP address"

  return res.json({ success: true, allowed, clientIp, message })
}

module.exports = {
  getCoinSlotStatus,
  startCoinSession,
  insertCoin,
  finalizeCoinSession,
  cancelCoinSession,
  formatDuration,
  computeDurationFromPulses,
  registerCoin,
  requireInsertAccess,
  findClientIp,
  checkIp,
}
