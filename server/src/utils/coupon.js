const crypto = require("crypto")

function generateCouponCode() {
  const randomPart = crypto.randomBytes(12).toString("hex").toUpperCase()
  const groups = randomPart.match(/.{1,4}/g)
  return `WIFI-${groups.join("-")}`
}

function hashCouponCode(code) {
  const normalizedCode = code
    .trim()
    .toUpperCase()
    .replace(/-/g, "")
  return crypto.createHash("sha256").update(normalizedCode).digest("hex")
}

module.exports = { generateCouponCode, hashCouponCode }
