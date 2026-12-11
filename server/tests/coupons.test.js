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
  describe("card management", () => {
    async function createBatch(cookie, quantity = 2) {
      const generated = await request(app)
        .post("/api/coupons/batches")
        .set("Origin", "http://localhost:5173")
        .set("Cookie", cookie)
        .send({ batchName: "Card Batch", quantity, durationSeconds: 3600 })
      return generated.body
    }

    function listCoupons(cookie, batchId) {
      return request(app)
        .get(`/api/coupons/batches/${batchId}/coupons`)
        .set("Cookie", cookie)
    }

    test("lists unused codes for QR cards and a batch thumbnail", async () => {
      const cookie = await loginAdmin()
      const { batch, coupons } = await createBatch(cookie)

      const listed = await listCoupons(cookie, batch.id)
      expect(listed.body.coupons.map((c) => c.code).sort()).toEqual(
        [...coupons].sort(),
      )

      const batches = await request(app)
        .get("/api/coupons/batches")
        .set("Cookie", cookie)
      expect(coupons).toContain(batches.body.batches[0].thumbnailCode)
    })

    test("updates a coupon's duration and expiry", async () => {
      const cookie = await loginAdmin()
      const { batch } = await createBatch(cookie)
      const [first] = (await listCoupons(cookie, batch.id)).body.coupons
      const redeemBy = new Date(Date.now() + 86400000).toISOString()

      const updated = await request(app)
        .patch(`/api/coupons/${first.id}`)
        .set("Origin", "http://localhost:5173")
        .set("Cookie", cookie)
        .send({ durationSeconds: 90061, redeemBy })
      expect(updated.status).toBe(200)

      const [after] = (await listCoupons(cookie, batch.id)).body.coupons
      expect(after.durationSeconds).toBe(90061)
      expect(new Date(after.redeemBy).getTime()).toBeGreaterThan(Date.now())
    })

    test("rejects out-of-range durations", async () => {
      const cookie = await loginAdmin()
      const { batch } = await createBatch(cookie, 1)
      const [first] = (await listCoupons(cookie, batch.id)).body.coupons
      for (const durationSeconds of [10, 31 * 86400, 1.5, "abc"]) {
        const result = await request(app)
          .patch(`/api/coupons/${first.id}`)
          .set("Origin", "http://localhost:5173")
          .set("Cookie", cookie)
          .send({ durationSeconds })
        expect(result.status).toBe(400)
      }
    })

    test("updates every unused coupon when a batch duration changes", async () => {
      const cookie = await loginAdmin()
      const { batch } = await createBatch(cookie)
      const updated = await request(app)
        .patch(`/api/coupons/batches/${batch.id}`)
        .set("Origin", "http://localhost:5173")
        .set("Cookie", cookie)
        .send({ durationSeconds: 7200 })
      expect(updated.status).toBe(200)
      const listed = await listCoupons(cookie, batch.id)
      expect(listed.body.coupons.every((c) => c.durationSeconds === 7200)).toBe(
        true,
      )
    })

    test("deletes an unused coupon and lowers the batch quantity", async () => {
      const cookie = await loginAdmin()
      const { batch } = await createBatch(cookie)
      const [first] = (await listCoupons(cookie, batch.id)).body.coupons
      const deleted = await request(app)
        .delete(`/api/coupons/${first.id}`)
        .set("Origin", "http://localhost:5173")
        .set("Cookie", cookie)
      expect(deleted.status).toBe(200)

      const after = await listCoupons(cookie, batch.id)
      expect(after.body.coupons).toHaveLength(1)
      const detail = await request(app)
        .get(`/api/coupons/batches/${batch.id}`)
        .set("Cookie", cookie)
      expect(detail.body.batch.quantity).toBe(1)
    })

    test("keeps redeemed coupons and hides their codes", async () => {
      const cookie = await loginAdmin()
      const { batch, coupons } = await createBatch(cookie, 1)
      await request(app).post("/api/coupons/redeem").send({ code: coupons[0] })

      const [redeemed] = (await listCoupons(cookie, batch.id)).body.coupons
      expect(redeemed.status).toBe("redeemed")
      expect(redeemed.code).toBeNull()

      for (const call of [
        request(app).delete(`/api/coupons/${redeemed.id}`),
        request(app).patch(`/api/coupons/${redeemed.id}`).send({
          durationSeconds: 7200,
        }),
      ]) {
        const result = await call
          .set("Origin", "http://localhost:5173")
          .set("Cookie", cookie)
        expect(result.status).toBe(409)
      }
    })
  })
})
