const request = require("supertest")
const app = require("../src/app")
const { getAllowedOrigins } = require("../src/config/allowedOrigins")
const { resetDatabase, createAdmin } = require("./helpers/db")

const FIRST = "http://localhost:5173"
const SECOND = "http://localhost:5174"

describe("allowed origins", () => {
  const original = process.env.CLIENT_ORIGIN

  afterEach(() => {
    process.env.CLIENT_ORIGIN = original
  })

  describe("getAllowedOrigins", () => {
    test("reads one address", () => {
      process.env.CLIENT_ORIGIN = FIRST
      expect(getAllowedOrigins()).toEqual([FIRST])
    })

    test("reads a comma separated list and tidies it", () => {
      process.env.CLIENT_ORIGIN = ` ${FIRST}/ , ${SECOND},, `
      expect(getAllowedOrigins()).toEqual([FIRST, SECOND])
    })

    test("falls back to the default when nothing usable is set", () => {
      process.env.CLIENT_ORIGIN = " , "
      expect(getAllowedOrigins()).toEqual([FIRST])
      delete process.env.CLIENT_ORIGIN
      expect(getAllowedOrigins()).toEqual([FIRST])
    })
  })

  describe("CORS with several origins", () => {
    beforeEach(() => {
      process.env.CLIENT_ORIGIN = `${FIRST},${SECOND}`
    })

    test.each([FIRST, SECOND])(
      "answers a preflight from %s with that one origin",
      async (origin) => {
        const res = await request(app)
          .options("/api/appearance/branding")
          .set("Origin", origin)
          .set("Access-Control-Request-Method", "PUT")
        expect(res.headers["access-control-allow-origin"]).toBe(origin)
        expect(res.headers["access-control-allow-credentials"]).toBe("true")
      },
    )

    test("a normal request gets a single origin value, never the list", async () => {
      const res = await request(app)
        .get("/api/appearance")
        .set("Origin", SECOND)
      expect(res.status).toBe(200)
      expect(res.headers["access-control-allow-origin"]).toBe(SECOND)
    })

    test("another website gets no CORS permission", async () => {
      const res = await request(app)
        .get("/api/appearance")
        .set("Origin", "http://evil.example")
      expect(res.headers["access-control-allow-origin"]).toBeUndefined()
    })
  })

  describe("admin origin check with several origins", () => {
    let cookie

    beforeEach(async () => {
      process.env.CLIENT_ORIGIN = `${FIRST},${SECOND}`
      await resetDatabase()
      const admin = await createAdmin()
      const login = await request(app)
        .post("/api/auth/login")
        .set("Origin", SECOND)
        .send({ username: admin.username, password: admin.password })
      cookie = login.headers["set-cookie"]
    })

    test.each([FIRST, SECOND])(
      "accepts an admin request from %s",
      async (origin) => {
        const res = await request(app)
          .put("/api/appearance/branding")
          .set("Origin", origin)
          .set("Cookie", cookie)
          .send({ siteName: "Ok", logoMediaId: null })
        expect(res.status).toBe(200)
      },
    )

    test("still refuses an origin that is not in the list", async () => {
      const res = await request(app)
        .put("/api/appearance/branding")
        .set("Origin", "http://localhost:9999")
        .set("Cookie", cookie)
        .send({ siteName: "No", logoMediaId: null })
      expect(res.status).toBe(403)
    })
  })
})
