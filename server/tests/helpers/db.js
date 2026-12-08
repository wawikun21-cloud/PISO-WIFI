const bcrypt = require("bcrypt")
const pool = require("../../src/config/database")

if (
  process.env.NODE_ENV !== "test" ||
  process.env.DB_NAME !== "wifi_coupon_portal_test"
) {
  throw new Error("Database test helpers require the dedicated test database.")
}

async function resetDatabase() {
  const connection = await pool.getConnection()
  try {
    await connection.query("SET FOREIGN_KEY_CHECKS = 0")
    try {
      await connection.query("TRUNCATE TABLE page_appearance")
      await connection.query("TRUNCATE TABLE branding_settings")
      await connection.query("TRUNCATE TABLE appearance_media")
      await connection.query("TRUNCATE TABLE wifi_sessions")
      await connection.query("TRUNCATE TABLE coupons")
      await connection.query("TRUNCATE TABLE coupon_batches")
      await connection.query("TRUNCATE TABLE admin_users")
    } finally {
      await connection.query("SET FOREIGN_KEY_CHECKS = 1")
    }
  } finally {
    connection.release()
  }
}

async function createAdmin(
  username = "testadmin",
  password = "TestPassword123!",
) {
  const hash = await bcrypt.hash(password, 12)
  const [result] = await pool.execute(
    "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
    [username, hash],
  )
  return { id: result.insertId, username, password }
}

module.exports = { resetDatabase, createAdmin, pool }
