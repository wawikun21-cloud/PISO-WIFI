const jwt = require("jsonwebtoken")
const pool = require("../config/database")

const COOKIE_NAME = "wifi_admin_token"

function getCookieValue(cookieHeader, name) {
  if (!cookieHeader) {
    return null
  }

  for (const cookie of cookieHeader.split(";")) {
    const separatorIndex = cookie.indexOf("=")
    if (separatorIndex === -1) {
      continue
    }
    const key = cookie.slice(0, separatorIndex).trim()
    if (key === name) {
      return decodeURIComponent(cookie.slice(separatorIndex + 1).trim())
    }
  }

  return null
}

async function requireAdmin(req, res, next) {
  const token = getCookieValue(req.headers.cookie, COOKIE_NAME)
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Administrator authentication is required.",
    })
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured correctly.",
    })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "wifi-coupon-portal",
    })
    const adminId = Number(payload.sub)
    if (!Number.isSafeInteger(adminId) || adminId < 1) {
      throw new Error("Invalid administrator token subject.")
    }

    const [admins] = await pool.execute(
      "SELECT id, username FROM admin_users WHERE id = ? LIMIT 1",
      [adminId],
    )
    if (admins.length !== 1) {
      return res.status(401).json({
        success: false,
        message: "Administrator account is no longer available.",
      })
    }

    req.admin = admins[0]
    return next()
  } catch (error) {
    if (
      error.name !== "JsonWebTokenError" &&
      error.name !== "TokenExpiredError"
    ) {
      console.error("Administrator authentication failed:", error.message)
    }
    return res.status(401).json({
      success: false,
      message: "Your administrator session is invalid or expired. Please log in again.",
    })
  }
}

function requireSameOrigin(req, res, next) {
  const requestOrigin = req.get("Origin")
  const allowedOrigin =
    process.env.CLIENT_ORIGIN || "http://localhost:5173"
  if (requestOrigin && requestOrigin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed.",
    })
  }
  return next()
}

module.exports = { requireAdmin, requireSameOrigin, COOKIE_NAME }
