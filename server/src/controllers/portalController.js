const pool = require("../config/database")
const { getClientMac, normalizeIp } = require("../services/gateway")

async function portalStatus(req, res) {
  try {
    const mac = await getClientMac(normalizeIp(req.socket.remoteAddress))
    let remainingSeconds = 0

    if (mac) {
      const [rows] = await pool.execute(
        `SELECT TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), MAX(expires_at)) AS remaining
         FROM wifi_sessions
         WHERE client_mac = ? AND status = 'active' AND expires_at > UTC_TIMESTAMP()
         LIMIT 1`,
        [mac],
      )
      remainingSeconds = Number(rows[0]?.remaining || 0)
    }

    res.set("Cache-Control", "no-store")
    return res.json({
      success: true,
      active: remainingSeconds > 0,
      remainingSeconds,
    })
  } catch (error) {
    console.error("Portal status failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to check your connection status.",
    })
  }
}

module.exports = { portalStatus }
