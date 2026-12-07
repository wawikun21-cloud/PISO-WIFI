const DEFAULT_ORIGIN = "http://localhost:5173"

// CLIENT_ORIGIN may hold one address or several separated by commas, for
// example "http://localhost:5173,http://localhost:5174". Read at call time so
// a changed environment is picked up.
function getAllowedOrigins() {
  const origins = (process.env.CLIENT_ORIGIN || DEFAULT_ORIGIN)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)
  return origins.length > 0 ? origins : [DEFAULT_ORIGIN]
}

module.exports = { getAllowedOrigins }
