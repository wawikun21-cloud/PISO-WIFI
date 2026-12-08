require("dotenv").config()

const app = require("./src/app")
const pool = require("./src/config/database")
const {
  startSessionExpirationService,
  stopSessionExpirationService,
} = require("./src/services/sessionExpirationService")
const {
  startGatewaySync,
  stopGatewaySync,
} = require("./src/services/gatewaySync")
const {
  startCoinPulseReader,
  stopCoinPulseReader,
} = require("./src/services/coinPulseReader")
const { registerCoin } = require("./src/controllers/coinSlotController")
const {
  runMigrations,
  isMigrationRunEnabled,
} = require("./src/services/migrationService")

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.")
  }
  const connection = await pool.getConnection()
  await connection.ping()
  connection.release()

  // Optional: bring the database up to date before serving requests. If a
  // migration fails the server does not start, rather than run on a half
  // updated database.
  if (isMigrationRunEnabled()) {
    process.stdout.write("MIGRATION_RUN=true: checking database migrations...\n")
    const applied = await runMigrations({
      log: (message) => process.stdout.write(`${message}\n`),
    })
    if (applied.length === 0) {
      process.stdout.write("Database is up to date.\n")
    }
  }

  startSessionExpirationService()
  startGatewaySync()
  // Coin acceptor on GPIO (does nothing unless COIN_GPIO_LINE is set).
  startCoinPulseReader({ onCoin: (pesos) => registerCoin(pesos, "hardware") }).catch(
    (error) => console.error("[CoinReader] failed to start:", error.message),
  )

  const server = app.listen(PORT, () => {
    process.stdout.write(`Server running on http://localhost:${PORT}\n`)
  })

  let isShuttingDown = false
  const shutdown = async () => {
    if (isShuttingDown) return
    isShuttingDown = true
    stopSessionExpirationService()
    stopGatewaySync()
    stopCoinPulseReader()
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  }

  process.once("SIGINT", shutdown)
  process.once("SIGTERM", shutdown)
}

startServer().catch(async (error) => {
  console.error("Server startup failed:", error.message)
  await pool.end().catch(() => {})
  process.exit(1)
})
