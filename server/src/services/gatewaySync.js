const pool = require("../config/database")
const { allowClient } = require("./gateway")

let timer = null

async function syncGateway() {
  try {
    const [rows] = await pool.query(
      `SELECT client_mac,
              TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), MAX(expires_at)) AS remaining
       FROM wifi_sessions
       WHERE status = 'active'
         AND expires_at > UTC_TIMESTAMP()
         AND client_mac IS NOT NULL
       GROUP BY client_mac`,
    )
    for (const row of rows) {
      const remaining = Number(row.remaining)
      if (remaining > 0) {
        await allowClient(row.client_mac, remaining)
      }
    }
  } catch (error) {
    console.error("Gateway sync failed:", error.message)
  }
}

function startGatewaySync() {
  if (timer) return
  syncGateway()
  timer = setInterval(syncGateway, 15000)
  timer.unref?.()
}

function stopGatewaySync() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

module.exports = { syncGateway, startGatewaySync, stopGatewaySync }
