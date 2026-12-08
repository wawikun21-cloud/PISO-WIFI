const net = require("node:net")
const pool = require("../config/database")

// In-memory coin slot state with multi-user lock and 30s timeout
let coinSlotState = {
  isActive: false,           // session exists
  accepting: false,          // acceptor enabled (hardware should respect this)
  pulseCount: 0,
  coinBreakdown: { 1: 0, 5: 0, 10: 0, 20: 0 },
  sessionId: null,
  lastUpdate: Date.now(),
  // Multi-user lock fields
  lockedBy: null,            // client identifier (hash of IP + user agent)
  lockExpiresAt: null,       // timestamp when 30s lock expires
  timeoutTimer: null,        // setTimeout reference for auto-cancel
}

// Generate client identifier from request
function getClientId(req) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown"
  const ua = req.get("user-agent") || ""
  // Simple hash of IP + UA for client identification
  let hash = 0
  const str = ip + ua
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(36)
}

// Compute duration from coin breakdown
function computeDurationFromPulses(breakdown) {
  const durations = { 1: 600, 5: 3600, 10: 7200, 20: 18000 }
  let total = 0
  for (const [value, count] of Object.entries(breakdown)) {
    if (durations[value]) {
      total += durations[value] * count
    }
  }
  return total
}

// Format duration as HH:MM:SS
function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600).toString().padStart(2, "0")
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0")
  const secs = (seconds % 60).toString().padStart(2, "0")
  return `${hrs}:${mins}:${secs}`
}

// Clear any existing timeout timer
function clearTimeoutTimer() {
  if (coinSlotState.timeoutTimer) {
    clearTimeout(coinSlotState.timeoutTimer)
    coinSlotState.timeoutTimer = null
  }
}

// Start 30-second timeout timer (auto-cancels session)
function startTimeoutTimer() {
  clearTimeoutTimer()
  coinSlotState.lockExpiresAt = Date.now() + 30000 // 30 seconds
  coinSlotState.timeoutTimer = setTimeout(() => {
    console.log("[CoinSlot] 30s timeout reached, auto-cancelling session")
    cancelSessionInternal()
  }, 30000)
}

// Reset timeout timer to 30 seconds from now
function resetTimeoutTimer() {
  startTimeoutTimer()
}

// Internal session cancellation (called by timeout or explicit cancel)
function cancelSessionInternal() {
  clearTimeoutTimer()
  coinSlotState = {
    isActive: false,
    accepting: false,
    pulseCount: 0,
    coinBreakdown: { 1: 0, 5: 0, 10: 0, 20: 0 },
    sessionId: null,
    lastUpdate: Date.now(),
    lockedBy: null,
    lockExpiresAt: null,
    timeoutTimer: null,
  }
}

// Release lock (called by finalize or explicit cancel)
function releaseLock() {
  clearTimeoutTimer()
  coinSlotState.lockedBy = null
  coinSlotState.lockExpiresAt = null
  coinSlotState.accepting = false
}

// Check if lock is expired
function isLockExpired() {
  return coinSlotState.lockExpiresAt && Date.now() > coinSlotState.lockExpiresAt
}

// Check if current client owns the lock
function ownsLock(clientId) {
  return coinSlotState.lockedBy === clientId && coinSlotState.isActive
}

// Get time remaining on lock (in seconds)
function getTimeRemaining() {
  if (!coinSlotState.lockExpiresAt) return 0
  const remaining = Math.max(0, Math.ceil((coinSlotState.lockExpiresAt - Date.now()) / 1000))
  return remaining
}

async function getCoinSlotStatus(req, res) {
  const clientId = getClientId(req)
  const duration = computeDurationFromPulses(coinSlotState.coinBreakdown)
  const timeRemaining = getTimeRemaining()
  const isLockedByMe = ownsLock(clientId)
  const isLocked = coinSlotState.lockedBy !== null && coinSlotState.isActive

  return res.json({
    success: true,
    isActive: coinSlotState.isActive,
    accepting: coinSlotState.accepting,
    pulseCount: coinSlotState.pulseCount,
    coinBreakdown: coinSlotState.coinBreakdown,
    totalDuration: duration,
    formattedDuration: formatDuration(duration),
    sessionId: coinSlotState.sessionId,
    lastUpdate: coinSlotState.lastUpdate,
    // Multi-user lock info
    lockedBy: coinSlotState.lockedBy,
    lockExpiresAt: coinSlotState.lockExpiresAt ? new Date(coinSlotState.lockExpiresAt).toISOString() : null,
    timeRemaining,
    isLockedByCurrentClient: isLockedByMe,
    isLocked,
  })
}

async function startCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if already locked by another client
  if (coinSlotState.lockedBy && coinSlotState.lockedBy !== clientId) {
    if (!isLockExpired()) {
      return res.status(409).json({
        success: false,
        lockAcquired: false,
        message: "Another user is inserting coins",
        lockedBy: coinSlotState.lockedBy,
        timeRemaining: getTimeRemaining(),
      })
    } else {
      // Lock expired, clear it
      cancelSessionInternal()
    }
  }

  // If same client trying to start again, allow (re-acquire)
  if (coinSlotState.lockedBy === clientId && coinSlotState.isActive) {
    // Reset timer
    startTimeoutTimer()
    const duration = computeDurationFromPulses(coinSlotState.coinBreakdown)
    return res.json({
      success: true,
      lockAcquired: true,
      message: "Session re-acquired. Insert coins.",
      sessionId: coinSlotState.sessionId,
      timeRemaining: getTimeRemaining(),
    })
  }

  // Start new session and acquire lock
  coinSlotState = {
    isActive: true,
    accepting: true,
    pulseCount: 0,
    coinBreakdown: { 1: 0, 5: 0, 10: 0, 20: 0 },
    sessionId: `session_${Date.now()}`,
    lastUpdate: Date.now(),
    lockedBy: clientId,
    lockExpiresAt: null,
    timeoutTimer: null,
  }

  startTimeoutTimer()

  return res.json({
    success: true,
    lockAcquired: true,
    message: "Coin session started. Insert coins.",
    sessionId: coinSlotState.sessionId,
    timeRemaining: getTimeRemaining(),
  })
}

async function insertCoin(req, res) {
  const clientId = getClientId(req)
  const { value } = req.body

  // Validate coin value
  if (![1, 5, 10, 20].includes(value)) {
    return res.status(400).json({ success: false, message: "Invalid coin value" })
  }

  // Check if session is active
  if (!coinSlotState.isActive) {
    return res.status(400).json({ success: false, message: "No active coin session. Start a session first." })
  }

  // Check if lock is owned by current client
  if (!ownsLock(clientId)) {
    return res.status(403).json({
      success: false,
      message: "Session locked by another user",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }

  // Check if accepting coins
  if (!coinSlotState.accepting) {
    return res.status(400).json({ success: false, message: "Coin acceptor not ready. Start a session first." })
  }

  // Check if lock expired
  if (isLockExpired()) {
    cancelSessionInternal()
    return res.status(400).json({ success: false, message: "Session expired. Please start again." })
  }

  // Insert coin
  coinSlotState.pulseCount += value
  coinSlotState.coinBreakdown[value] = (coinSlotState.coinBreakdown[value] || 0) + 1
  coinSlotState.lastUpdate = Date.now()

  // Reset timeout timer on each coin insert
  resetTimeoutTimer()

  const duration = computeDurationFromPulses(coinSlotState.coinBreakdown)

  return res.json({
    success: true,
    message: `₱${value} coin inserted`,
    pulseCount: coinSlotState.pulseCount,
    coinBreakdown: coinSlotState.coinBreakdown,
    totalDuration: duration,
    formattedDuration: formatDuration(duration),
    timeRemaining: getTimeRemaining(),
  })
}

async function finalizeCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if session is active
  if (!coinSlotState.isActive) {
    return res.status(400).json({ success: false, message: "No active coin session" })
  }

  // Check if lock is owned by current client
  if (!ownsLock(clientId)) {
    return res.status(403).json({
      success: false,
      message: "Session locked by another user",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }

  const duration = computeDurationFromPulses(coinSlotState.coinBreakdown)
  const sessionId = coinSlotState.sessionId

  // Create coupon batch with the computed duration
  const coinBreakdown = Object.entries(coinSlotState.coinBreakdown)
    .filter(([_, count]) => count > 0)
    .map(([value, quantity]) => ({ valuePesos: parseInt(value), quantity }))

  // Release lock and reset state
  releaseLock()
  coinSlotState = {
    isActive: false,
    accepting: false,
    pulseCount: 0,
    coinBreakdown: { 1: 0, 5: 0, 10: 0, 20: 0 },
    sessionId: null,
    lastUpdate: Date.now(),
    lockedBy: null,
    lockExpiresAt: null,
    timeoutTimer: null,
  }

  return res.json({
    success: true,
    message: "Access granted!",
    sessionId,
    coinBreakdown,
    totalDuration: duration,
    formattedDuration: formatDuration(duration),
  })
}

async function cancelCoinSession(req, res) {
  const clientId = getClientId(req)

  // Check if session is active
  if (!coinSlotState.isActive) {
    return res.status(400).json({ success: false, message: "No active coin session" })
  }

  // Check if lock is owned by current client (or allow force cancel if lock expired)
  if (!ownsLock(clientId) && !isLockExpired()) {
    return res.status(403).json({
      success: false,
      message: "Session locked by another user",
      lockedBy: coinSlotState.lockedBy,
      timeRemaining: getTimeRemaining(),
    })
  }

  cancelSessionInternal()

   return res.json({
     success: true,
     message: "Session cancelled",
   })
}

// The Orange Pi connects directly to clients, so the socket address is authoritative.
function findClientIp(req) {
  const remoteAddress = req.socket?.remoteAddress
  if (typeof remoteAddress !== "string") {
    return null
  }

  if (net.isIP(remoteAddress) === 4) {
    return remoteAddress
  }

  const mappedAddress = /^::ffff:(.+)$/i.exec(remoteAddress)
  if (mappedAddress && net.isIP(mappedAddress[1]) === 4) {
    return mappedAddress[1]
  }

  return net.isIP(remoteAddress) ? remoteAddress : null
}

function isAllowedClientIp(clientIp) {
  if (net.isIP(clientIp) !== 4) {
    return false
  }

  const [first, second, third] = clientIp.split(".").map(Number)
  return first === 10 && second === 0 && third === 0
}

function checkIp(req, res) {
  const clientIp = findClientIp(req)
  const allowed = isAllowedClientIp(clientIp)
  const message = allowed
    ? "Connected to Pisowifi network"
    : clientIp
    ? "Not connected to PisoWiFi network (client IP is outside 10.0.0.0/24)"
    : "Unable to determine a valid client IP address"

  return res.json({ success: true, allowed, clientIp, message })
}

module.exports = {
  getCoinSlotStatus,
  startCoinSession,
  insertCoin,
  finalizeCoinSession,
  cancelCoinSession,
  formatDuration,
  computeDurationFromPulses,
  findClientIp,
  checkIp,
}