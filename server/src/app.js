const express = require("express")
const path = require("path")
const cors = require("cors")
const pool = require("./config/database")
const authRoutes = require("./routes/authRoutes")
const couponRoutes = require("./routes/couponRoutes")
const appearanceRoutes = require("./routes/appearanceRoutes")
const coinDenominationRoutes = require("./routes/coinDenominationRoutes")
const coinSlotRoutes = require("./routes/coinSlotRoutes")
const captivePortal = require("./middleware/captivePortal")
const { getAllowedOrigins } = require("./config/allowedOrigins")
const { portalStatus } = require("./controllers/portalController")

const app = express()

app.use(captivePortal)
app.use(
  cors({
    // Answers with the one matching origin, never the whole list. Requests
    // without an Origin header (curl, server-to-server) are not browser CORS.
    origin: (origin, callback) =>
      callback(null, !origin || getAllowedOrigins().includes(origin)),
    credentials: true,
  }),
)
app.use(express.json({ limit: "100kb" }))

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT DATABASE() AS database_name")
    return res.status(200).json({
      success: true,
      message: "Wi-Fi Coupon Portal API is running.",
      database: rows[0].database_name,
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Database connection failed.",
    })
  }
})

app.get("/api/portal/status", portalStatus)
app.use("/api/auth", authRoutes)
app.use("/api/coupons", couponRoutes)
app.use("/api/appearance", appearanceRoutes)
app.use("/api/coin-denominations", coinDenominationRoutes)
app.use("/api/coin-slot", coinSlotRoutes)

app.use(express.static(path.join(__dirname, "..", "..", "client", "dist")))
app.get("/{*splat}", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next()
  return res.sendFile(
    path.join(__dirname, "..", "..", "client", "dist", "index.html"),
  )
})

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  })
})

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  })
})

module.exports = app
