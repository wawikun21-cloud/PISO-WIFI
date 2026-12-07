const pool = require("../src/config/database")
const { runMigrations } = require("../src/services/migrationService")

// Manual migration: `npm run migrate`. The same code runs at server startup
// when MIGRATION_RUN=true.
async function migrate() {
  const applied = await runMigrations({
    log: (message) => process.stdout.write(`${message}\n`),
  })
  if (applied.length === 0) {
    process.stdout.write("Database is up to date.\n")
  }
  await pool.end()
}

migrate().catch(async (error) => {
  console.error("Migration failed:", error.message)
  await pool.end().catch(() => {})
  process.exit(1)
})
