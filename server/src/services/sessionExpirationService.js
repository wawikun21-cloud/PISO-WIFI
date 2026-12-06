const pool = require("../config/database")

let expirationTimer = null
let isRunning = false

async function expireSessions() {
  if (isRunning) return
  isRunning = true
  try {
    await pool.execute(
      `UPDATE wifi_sessions
       SET status = 'expired', ended_at = UTC_TIMESTAMP(),
           end_reason = 'time_expired'
       WHERE status = 'active' AND expires_at <= UTC_TIMESTAMP()`,
    )
    await pool.execute(
      `UPDATE coupons
       SET status = 'expired'
       WHERE status = 'unused'
         AND redeem_by IS NOT NULL
         AND redeem_by <= UTC_TIMESTAMP()`,
    )
  } catch (error) {
    console.error("Session expiration failed:", error.message)
  } finally {
    isRunning = false
  }
}

function startSessionExpirationService() {
  if (expirationTimer) return
  expireSessions()
  expirationTimer = setInterval(expireSessions, 15000)
  expirationTimer.unref?.()
}

function stopSessionExpirationService() {
  if (expirationTimer) {
    clearInterval(expirationTimer)
    expirationTimer = null
  }
}

module.exports = {
  expireSessions,
  startSessionExpirationService,
  stopSessionExpirationService,
}
