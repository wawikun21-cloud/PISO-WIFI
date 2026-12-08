function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 5, message }) {
  const store = new Map()

  function cleanup(now) {
    for (const [key, entry] of store.entries()) {
      if (now >= entry.resetAt) {
        store.delete(key)
      }
    }
  }

  function middleware(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown"
    const now = Date.now()
    cleanup(now)

    let entry = store.get(key)
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs }
      store.set(key, entry)
    }

    entry.count += 1
    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        message: message || "Too many requests. Please try again later.",
      })
    }

    return next()
  }

  middleware.reset = () => store.clear()
  return middleware
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT) || 5,
  message: "Too many login attempts. Please try again later.",
})

const redeemRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.REDEEM_RATE_LIMIT) || 20,
  message: "Too many redemption attempts. Please try again later.",
})

const uploadRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.UPLOAD_RATE_LIMIT) || 30,
  message: "Too many uploads. Please try again later.",
})

// Coin slot rate limiter - much higher limits for hardware polling
const coinSlotRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.COIN_SLOT_RATE_LIMIT) || 1000,
  message: "Too many coin slot requests. Please try again later.",
})

module.exports = {
  createRateLimiter,
  loginRateLimiter,
  redeemRateLimiter,
  uploadRateLimiter,
  coinSlotRateLimiter,
}
