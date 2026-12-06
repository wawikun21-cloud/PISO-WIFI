const fs = require("fs/promises")
const path = require("path")
const pool = require("../src/config/database")

async function migrate() {
  if (!process.env.DB_NAME) {
    throw new Error("DB_NAME is required.")
  }
  const sqlDirectory = path.join(__dirname, "..", "sql")
  const files = (await fs.readdir(sqlDirectory))
    .filter((file) => /^\d+.*\.sql$/.test(file))
    .sort()

  const connection = await pool.getConnection()
  try {
    for (const file of files) {
      const sql = await fs.readFile(path.join(sqlDirectory, file), "utf8")
      const statements = sql
        .split(/;\s*(?:\r?\n|$)/)
        .map((statement) => statement.trim())
        .filter(Boolean)
      for (const statement of statements) {
        await connection.query(statement)
      }
      process.stdout.write(`Applied ${file}\n`)
    }
  } finally {
    connection.release()
  }
  await pool.end()
}

migrate().catch(async (error) => {
  console.error("Migration failed:", error.message)
  await pool.end().catch(() => {})
  process.exit(1)
})
