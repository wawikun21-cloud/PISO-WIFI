const request = require("supertest")
const app = require("../src/app")
const { resetDatabase, createAdmin } = require("./helpers/db")
const {
  expireSessions,
} = require("../src/services/sessionExpirationService")
const { pool } = require("./helpers/db")

describe("Coupon lifecycle", () => {
  beforeEach(resetDatabase)

  test("prevents concurrent double redemption", async () => {
    const admin = await createAdmin()
    const login = await request(app)
      .post("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ username: admin.username, password: admin.password })
    const cookie = login.headers["set-cookie"]
    const generated = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
      .send({ batchName: "Concurrent", quantity: 1, durationSeconds: 3600 })
    const code = generated.body.coupons[0]

    const [first, second] = await Promise.all([
      request(app).post("/api/coupons/redeem").send({ code }),
      request(app).post("/api/coupons/redeem").send({ code }),
    ])
    expect([first.status, second.status].sort()).toEqual([201, 409])
  })

  test("expires sessions idempotently", async () => {
    const admin = await createAdmin()
    const login = await request(app)
      .post("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ username: admin.username, password: admin.password })
    const cookie = login.headers["set-cookie"]
    const generated = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
      .send({ batchName: "Expiry", quantity: 1, durationSeconds: 3600 })
    const code = generated.body.coupons[0]
    const redeemed = await request(app)
      .post("/api/coupons/redeem")
      .send({ code })
    expect(redeemed.status).toBe(201)

    await pool.execute(
      "UPDATE wifi_sessions SET expires_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE id = ?",
      [redeemed.body.session.id],
    )
    await expireSessions()
    const [afterFirst] = await pool.execute(
      "SELECT status FROM wifi_sessions WHERE id = ?",
      [redeemed.body.session.id],
    )
    expect(afterFirst[0].status).toBe("expired")

    await expireSessions()
    const [afterSecond] = await pool.execute(
      "SELECT status FROM wifi_sessions WHERE id = ?",
      [redeemed.body.session.id],
    )
    expect(afterSecond[0].status).toBe("expired")
  })
})
