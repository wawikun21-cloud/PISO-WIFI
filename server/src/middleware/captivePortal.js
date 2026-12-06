const { normalizeIp } = require("../services/gateway")

function captivePortal(req, res, next) {
  const host = process.env.PORTAL_HOST || "10.0.0.1"
  const prefix = process.env.PORTAL_SUBNET || "10.0.0."
  const fromHotspot = normalizeIp(req.socket.remoteAddress).startsWith(prefix)

  if (!fromHotspot || req.hostname === host) {
    return next()
  }

  res.set("Cache-Control", "no-store")
  return res.redirect(302, `http://${host}/`)
}

module.exports = captivePortal
