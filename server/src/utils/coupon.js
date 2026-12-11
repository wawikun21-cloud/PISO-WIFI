const crypto = require("crypto")

const CIPHER = "aes-256-gcm"
const IV_BYTES = 12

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

// The 32-byte key comes from COUPON_ENCRYPTION_KEY, or from JWT_SECRET when
// that is not set. Either way it is only ever hashed, never stored.
function getEncryptionKey() {
  const secret = process.env.COUPON_ENCRYPTION_KEY || process.env.JWT_SECRET
  if (!secret) {
    throw new Error("COUPON_ENCRYPTION_KEY or JWT_SECRET is required.")
  }
  return crypto.createHash("sha256").update(`coupon-code:${secret}`).digest()
}

// Lets the admin dashboard show a QR code for a coupon that is still unused.
// The redemption flow keeps using the one-way hash; this copy is only read by
// the admin-only coupon list. Format: iv.tag.ciphertext (base64url).
function encryptCouponCode(code) {
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv(CIPHER, getEncryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(code, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString("base64url"))
    .join(".")
}

// Returns null when the value is missing (coupons made before this feature) or
// cannot be decrypted (the key changed), so one bad row never breaks a list.
function decryptCouponCode(value) {
  if (!value) {
    return null
  }
  try {
    const [iv, tag, encrypted] = value
      .split(".")
      .map((part) => Buffer.from(part, "base64url"))
    const decipher = crypto.createDecipheriv(CIPHER, getEncryptionKey(), iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8")
  } catch {
    return null
  }
}

module.exports = {
  generateCouponCode,
  hashCouponCode,
  encryptCouponCode,
  decryptCouponCode,
}
