const fs = require("fs/promises")
const path = require("path")
require("dotenv").config({
  path: path.join(__dirname, "..", ".env"),
})
const mysql = require("mysql2/promise")

const TEST_DB = "wifi_coupon_portal_test"

async function setupTestDatabase() {
  if (!process.env.DB_HOST || !process.env.DB_USER) {
    throw new Error("DB_HOST and DB_USER are required.")
  }

  const adminPool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    timezone: "Z",
  })

  try {
    await adminPool.query(
      `CREATE DATABASE IF NOT EXISTS \`${TEST_DB}\`
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    )

    const testPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: TEST_DB,
      timezone: "Z",
      multipleStatements: true,
    })

    try {
      await testPool.query("SET FOREIGN_KEY_CHECKS = 0")
      for (const table of [
        "schema_migrations",
        "page_appearance",
        "branding_settings",
        "appearance_media",
        "wifi_sessions",
        "coupons",
        "coupon_batches",
        "admin_users",
      ]) {
        await testPool.query(`DROP TABLE IF EXISTS \`${table}\``)
      }
      await testPool.query("SET FOREIGN_KEY_CHECKS = 1")

      const sqlDirectory = path.join(__dirname, "..", "sql")
      const files = (await fs.readdir(sqlDirectory))
        .filter((file) => /^\d+.*\.sql$/.test(file))
        .sort()
      for (const file of files) {
        const sql = await fs.readFile(path.join(sqlDirectory, file), "utf8")
        await testPool.query(sql)
      }
      process.stdout.write(`Test database ready: ${TEST_DB}\n`)
    } finally {
      await testPool.end()
    }
  } finally {
    await adminPool.end()
  }
}

module.exports = setupTestDatabase

if (require.main === module) {
  setupTestDatabase().catch((error) => {
    console.error("Test database setup failed:", error.message)
    process.exit(1)
  })
}
