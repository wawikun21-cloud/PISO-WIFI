const express = require("express")
const router = express.Router()
const {
  generateCouponBatch,
  redeemCoupon,
  listCouponBatches,
  getCouponBatch,
  listBatchCoupons,
  revokeCoupon,
  exportBatchCoupons,
  updateCouponBatch,
  deleteCouponBatch,
  updateCoupon,
  deleteCoupon,
} = require("../controllers/couponController")
const {
  requireAdmin,
  requireSameOrigin,
} = require("../middleware/requireAdmin")
const { redeemRateLimiter } = require("../middleware/rateLimit")

router.post("/batches", requireSameOrigin, requireAdmin, generateCouponBatch)
router.get("/batches", requireSameOrigin, requireAdmin, listCouponBatches)
router.get(
  "/batches/:batchId/export",
  requireSameOrigin,
  requireAdmin,
  exportBatchCoupons,
)
router.get(
  "/batches/:batchId",
  requireSameOrigin,
  requireAdmin,
  getCouponBatch,
)
router.patch(
  "/batches/:batchId",
  requireSameOrigin,
  requireAdmin,
  updateCouponBatch,
)
router.delete(
  "/batches/:batchId",
  requireSameOrigin,
  requireAdmin,
  deleteCouponBatch,
)
router.get(
  "/batches/:batchId/coupons",
  requireSameOrigin,
  requireAdmin,
  listBatchCoupons,
)
router.patch(
  "/:couponId/revoke",
  requireSameOrigin,
  requireAdmin,
  revokeCoupon,
)
router.patch("/:couponId", requireSameOrigin, requireAdmin, updateCoupon)
router.delete("/:couponId", requireSameOrigin, requireAdmin, deleteCoupon)
router.post("/redeem", redeemRateLimiter, redeemCoupon)

module.exports = router
