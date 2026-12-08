const express = require("express")
const router = express.Router()
const {
  listCoinDenominations,
  createCoinDenomination,
  updateCoinDenomination,
  deleteCoinDenomination,
} = require("../controllers/coinDenominationController")
const {
  requireAdmin,
  requireSameOrigin,
} = require("../middleware/requireAdmin")

router.get("/", requireSameOrigin, requireAdmin, listCoinDenominations)
router.post("/", requireSameOrigin, requireAdmin, createCoinDenomination)
router.patch("/:id", requireSameOrigin, requireAdmin, updateCoinDenomination)
router.delete("/:id", requireSameOrigin, requireAdmin, deleteCoinDenomination)

module.exports = router