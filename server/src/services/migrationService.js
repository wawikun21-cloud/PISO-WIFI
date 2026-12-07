const fs = require("fs/promises")
const path = require("path")
const pool = require("../config/database")

const DEFAULT_DIRECTORY = path.join(__dirname, "..", "..", "sql")
const LOCK_NAME = "wifi_portal_migrations"
const LOCK_WAIT_SECONDS = 60

// Only the exact word "true" turns on migrations at startup. Anything else
// (empty, "false", "1", a typo) leaves the database alone.
function isMigrationRunEnabled(value = process.env.MIGRATION_RUN) {
  return String(value ?? "").trim().toLowerCase() === "true"
}

function splitStatements(sql) {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean)
}

// Applies every numbered .sql file that has not been applied yet, in order, and
// remembers each one in the schema_migrations table, so a file never runs
// twice. A database lock makes two servers starting at once take turns.
//
// MySQL cannot undo table changes (DDL), so a file that fails halfway is not
// recorded and will run again from its first statement next time. Write
// migrations so that is safe, for example with CREATE TABLE IF NOT EXISTS.
//
// Returns the names of the files applied in this run.
async function runMigrations({
  directory = DEFAULT_DIRECTORY,
  log = () => {},
} = {}) {
  if (!process.env.DB_NAME) {
    throw new Error("DB_NAME is required.")
  }

  const files = (await fs.readdir(directory))
    .filter((file) => /^\d+.*\.sql$/.test(file))
    .sort()

  const connection = await pool.getConnection()
  const applied = []
  let hasLock = false
  try {
    const [[lock]] = await connection.query("SELECT GET_LOCK(?, ?) AS got", [
      LOCK_NAME,
      LOCK_WAIT_SECONDS,
    ])
    if (lock.got !== 1) {
      throw new Error("Another migration is still running. Try again shortly.")
    }
    hasLock = true

    await connection.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         filename VARCHAR(255) CHARACTER SET ascii NOT NULL PRIMARY KEY,
         applied_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
       ) ENGINE=InnoDB`,
    )
    const [rows] = await connection.query(
      "SELECT filename FROM schema_migrations",
    )
    const done = new Set(rows.map((row) => row.filename))

    for (const file of files) {
      if (done.has(file)) {
        continue
      }
      const sql = await fs.readFile(path.join(directory, file), "utf8")
      for (const statement of splitStatements(sql)) {
        await connection.query(statement)
      }
      await connection.query(
        "INSERT INTO schema_migrations (filename) VALUES (?)",
        [file],
      )
      applied.push(file)
      log(`Applied ${file}`)
    }
  } finally {
    if (hasLock) {
      await connection.query("SELECT RELEASE_LOCK(?)", [LOCK_NAME]).catch(() => {})
    }
    connection.release()
  }
  return applied
}

module.exports = { runMigrations, isMigrationRunEnabled, splitStatements }
