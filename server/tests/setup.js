process.env.DB_NAME = "wifi_coupon_portal_test"
process.env.NODE_ENV = "test"
process.env.GATEWAY_MODE = "mock"
process.env.CLIENT_ORIGIN = "http://localhost:5173"
process.env.LOGIN_RATE_LIMIT = "1000"
process.env.REDEEM_RATE_LIMIT = "1000"
process.env.JWT_SECRET =
  process.env.JWT_SECRET ||
  "test-only-jwt-secret-with-at-least-32-characters"
