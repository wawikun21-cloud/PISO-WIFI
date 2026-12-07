const bcrypt = require("bcrypt")
const pool = require("../../src/config/database")

async function resetDatabase() {
  await pool.query("SET FOREIGN_KEY_CHECKS = 0")
  await pool.query("TRUNCATE TABLE page_appearance")
  await pool.query("TRUNCATE TABLE branding_settings")
  await pool.query("TRUNCATE TABLE appearance_media")
  await pool.query("TRUNCATE TABLE wifi_sessions")
  await pool.query("TRUNCATE TABLE coupons")
  await pool.query("TRUNCATE TABLE coupon_batches")
  await pool.query("TRUNCATE TABLE admin_users")
  await pool.query("SET FOREIGN_KEY_CHECKS = 1")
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
