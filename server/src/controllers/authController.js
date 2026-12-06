const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const pool = require("../config/database")
const { COOKIE_NAME } = require("../middleware/requireAdmin")

const TOKEN_LIFETIME_SECONDS = 8 * 60 * 60

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "strict",
    path: "/api",
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  }
}

function setAuthCookie(res, token) {
  const options = cookieOptions()
  res.cookie(COOKIE_NAME, token, options)
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "strict",
    path: "/api",
  })
}

async function login(req, res) {
  const { username, password } = req.body || {}
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password ||
    username.trim().length > 50 ||
    password.length > 200
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid username and password are required.",
    })
  }

  try {
    const [admins] = await pool.execute(
      "SELECT id, username, password_hash FROM admin_users WHERE username = ? LIMIT 1",
      [username.trim()],
    )
    if (
      admins.length !== 1 ||
      !(await bcrypt.compare(password, admins[0].password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password.",
      })
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured correctly.",
      })
    }

    const admin = admins[0]
    const token = jwt.sign(
      { sub: String(admin.id), username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: TOKEN_LIFETIME_SECONDS, issuer: "wifi-coupon-portal" },
    )
    setAuthCookie(res, token)

    return res.status(200).json({
      success: true,
      message: "Administrator login successful.",
      admin: { id: admin.id, username: admin.username },
    })
  } catch (error) {
    console.error("Administrator login failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to log in.",
    })
  }
}

function getCurrentAdmin(req, res) {
  return res.status(200).json({
    success: true,
    admin: { id: req.admin.id, username: req.admin.username },
  })
}

function logout(req, res) {
  clearAuthCookie(res)
  return res.status(200).json({
    success: true,
    message: "Administrator logged out successfully.",
  })
}

module.exports = { login, getCurrentAdmin, logout }
