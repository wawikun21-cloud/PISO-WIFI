const request = require("supertest")
const app = require("../src/app")
const { resetDatabase, createAdmin } = require("./helpers/db")

describe("Administrator authentication", () => {
  beforeEach(resetDatabase)

  test("login, me, and logout", async () => {
    const admin = await createAdmin()
    const login = await request(app)
      .post("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ username: admin.username, password: admin.password })

    expect(login.status).toBe(200)
    const cookie = login.headers["set-cookie"]
    expect(cookie[0]).toContain("wifi_admin_token")
    expect(cookie[0]).toContain("HttpOnly")

    const me = await request(app)
      .get("/api/auth/me")
      .set("Cookie", cookie)
    expect(me.status).toBe(200)
    expect(me.body.admin.username).toBe(admin.username)

    const logout = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "http://localhost:5173")
      .set("Cookie", cookie)
    expect(logout.status).toBe(200)

    const meAfterLogout = await request(app)
      .get("/api/auth/me")
    expect(meAfterLogout.status).toBe(401)
  })

  test("rejects invalid credentials", async () => {
    await createAdmin()
    const result = await request(app)
      .post("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .send({ username: "testadmin", password: "wrong-password" })
    expect(result.status).toBe(401)
  })

  test("rejects unauthenticated protected reads", async () => {
    const result = await request(app).get("/api/coupons/batches")
    expect(result.status).toBe(401)
  })
})
