const express = require("express")
const router = express.Router()
const {
  getPublicAppearance,
  uploadMedia,
  updateBranding,
  updatePageAppearance,
  serveMedia,
} = require("../controllers/appearanceController")
const {
  requireAdmin,
  requireSameOrigin,
} = require("../middleware/requireAdmin")
const { parseUpload } = require("../middleware/uploadMedia")
const { uploadRateLimiter } = require("../middleware/rateLimit")

// Public: shown to everyone, including people who are not logged in.
router.get("/", getPublicAppearance)
router.get("/media/:filename", serveMedia)

// Administrators only. Authentication runs before the upload is read, so an
// anonymous request never makes the server buffer a file.
router.post(
  "/media",
  requireSameOrigin,
  requireAdmin,
  uploadRateLimiter,
  parseUpload,
  uploadMedia,
)
router.put("/branding", requireSameOrigin, requireAdmin, updateBranding)
router.put(
  "/pages/:page",
  requireSameOrigin,
  requireAdmin,
  updatePageAppearance,
)

module.exports = router
