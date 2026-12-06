const request = require("supertest")
const app = require("../src/app")
const { resetDatabase, createAdmin } = require("./helpers/db")

async function loginAdmin() {
  const admin = await createAdmin()
  const login = await request(app)
    .post("/api/auth/login")
    .set("Origin", "http://localhost:5173")
    .send({ username: admin.username, password: admin.password })
  return login.headers["set-cookie"]
}

describe("Coupon management", () => {
  beforeEach(resetDatabase)

  test("generates a batch and lists it", async () => {
    const cookie = await loginAdmin()
    const generated = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
      .send({ batchName: "Test Batch", quantity: 3, durationSeconds: 3600 })
    expect(generated.status).toBe(201)
    expect(generated.body.coupons).toHaveLength(3)

    const listed = await request(app)
      .get("/api/coupons/batches")
      .set("Cookie", cookie)
    expect(listed.status).toBe(200)
    expect(listed.body.batches).toHaveLength(1)
    expect(listed.body.batches[0].statusCounts.unused).toBe(3)
  })

  test("redeems once and rejects a duplicate", async () => {
    const cookie = await loginAdmin()
    const generated = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
      .send({ batchName: "Redeem Batch", quantity: 1, durationSeconds: 3600 })
    const code = generated.body.coupons[0]

    const first = await request(app)
      .post("/api/coupons/redeem")
      .send({ code })
    expect(first.status).toBe(201)

    const second = await request(app)
      .post("/api/coupons/redeem")
      .send({ code })
    expect(second.status).toBe(409)
  })

  test("revokes unused coupons only", async () => {
    const cookie = await loginAdmin()
    const generated = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
      .send({ batchName: "Revoke Batch", quantity: 1, durationSeconds: 3600 })
    const batchId = generated.body.batch.id
    const coupons = await request(app)
      .get(`/api/coupons/batches/${batchId}/coupons`)
      .set("Cookie", cookie)
    const couponId = coupons.body.coupons[0].id

    const revoked = await request(app)
      .patch(`/api/coupons/${couponId}/revoke`)
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
    expect(revoked.status).toBe(200)
  })

  test("rejects disallowed browser origins", async () => {
    const cookie = await loginAdmin()
    const result = await request(app)
      .post("/api/coupons/batches")
      .set("Origin", "http://evil.example")
      .set("Cookie", cookie)
      .send({ batchName: "Bad Origin", quantity: 1, durationSeconds: 3600 })
    expect(result.status).toBe(403)
  })
})
