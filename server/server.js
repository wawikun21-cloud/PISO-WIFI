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

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.")
  }
  const connection = await pool.getConnection()
  await connection.ping()
  connection.release()

  startSessionExpirationService()
  startGatewaySync()

  const server = app.listen(PORT, () => {
    process.stdout.write(`Server running on http://localhost:${PORT}\n`)
  })

  let isShuttingDown = false
  const shutdown = async () => {
    if (isShuttingDown) return
    isShuttingDown = true
    stopSessionExpirationService()
    stopGatewaySync()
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
