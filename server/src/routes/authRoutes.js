const express = require("express")
const router = express.Router()
const {
  login,
  getCurrentAdmin,
  logout,
} = require("../controllers/authController")
const {
  requireAdmin,
  requireSameOrigin,
} = require("../middleware/requireAdmin")
const { loginRateLimiter } = require("../middleware/rateLimit")

router.post("/login", requireSameOrigin, loginRateLimiter, login)
router.get("/me", requireAdmin, getCurrentAdmin)
router.post("/logout", requireSameOrigin, requireAdmin, logout)

module.exports = router
