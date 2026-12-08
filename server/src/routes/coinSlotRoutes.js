const express = require("express")
const router = express.Router()
const {
  getCoinSlotStatus,
  startCoinSession,
  insertCoin,
  requireInsertAccess,
  finalizeCoinSession,
  cancelCoinSession,
  checkIp,
} = require("../controllers/coinSlotController")
const { coinSlotRateLimiter } = require("../middleware/rateLimit")

// Public endpoints for coin slot (customer-facing)
router.get("/status", coinSlotRateLimiter, getCoinSlotStatus)
router.post("/start", coinSlotRateLimiter, startCoinSession)
router.post("/insert", coinSlotRateLimiter, requireInsertAccess, insertCoin)
router.post("/finalize", coinSlotRateLimiter, finalizeCoinSession)
router.post("/cancel", coinSlotRateLimiter, cancelCoinSession)
router.get("/check-ip", coinSlotRateLimiter, checkIp)

module.exports = router