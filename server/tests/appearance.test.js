const fs = require("fs/promises")
const path = require("path")
const request = require("supertest")
const app = require("../src/app")
const { UPLOAD_DIR } = require("../src/config/appearanceMedia")
const { deleteStaleUploads } = require("../src/services/appearanceService")
const { resetDatabase, createAdmin, pool } = require("./helpers/db")
const media = require("./helpers/media")

const ORIGIN = "http://localhost:5173"
const MB = 1024 * 1024

const validPage = {
  themeMode: "dark",
  accentColor: "#0F766E",
  overlayOpacity: 40,
  overlayBlur: 8,
  backgroundDesktopMediaId: null,
  backgroundMobileMediaId: null,
}

async function loginAdmin() {
  const admin = await createAdmin()
  const login = await request(app)
    .post("/api/auth/login")
    .set("Origin", ORIGIN)
    .send({ username: admin.username, password: admin.password })
  return login.headers["set-cookie"]
}

function upload(cookie, purpose, buffer, filename = "file.bin", type) {
  const req = request(app)
    .post("/api/appearance/media")
    .set("Origin", ORIGIN)
    .set("Cookie", cookie)
  if (purpose !== undefined) {
    req.field("purpose", purpose)
  }
  if (buffer) {
    req.attach("file", buffer, { filename, contentType: type })
  }
  return req
}

function put(cookie, url, body) {
  return request(app)
    .put(url)
    .set("Origin", ORIGIN)
    .set("Cookie", cookie)
    .send(body)
}

async function storedFiles() {
  try {
    return await fs.readdir(UPLOAD_DIR)
  } catch (error) {
    return []
  }
}

describe("Appearance", () => {
  let cookie

  beforeEach(async () => {
    await resetDatabase()
    await fs.rm(UPLOAD_DIR, { recursive: true, force: true })
    cookie = await loginAdmin()
  })

  afterAll(() => fs.rm(UPLOAD_DIR, { recursive: true, force: true }))

  describe("public settings", () => {
    test("return defaults to anyone before anything is configured", async () => {
      const res = await request(app).get("/api/appearance")
      expect(res.status).toBe(200)
      expect(res.headers["cache-control"]).toBe("no-cache")
      expect(res.body.branding).toEqual({ siteName: null, logo: null })
      expect(res.body.pages.customer).toEqual({
        themeMode: "system",
        accentColor: null,
        overlayOpacity: 0,
        overlayBlur: 0,
        backgroundDesktop: null,
        backgroundMobile: null,
      })
      expect(res.body.pages.admin.themeMode).toBe("system")
    })
  })

  describe("access control", () => {
    test.each([
      ["post", "/api/appearance/media"],
      ["put", "/api/appearance/branding"],
      ["put", "/api/appearance/pages/customer"],
    ])("%s %s needs an administrator", async (method, url) => {
      const res = await request(app)[method](url).set("Origin", ORIGIN).send({})
      expect(res.status).toBe(401)
    })

    test("an anonymous upload is refused and nothing is stored", async () => {
      const res = await request(app)
        .post("/api/appearance/media")
        .set("Origin", ORIGIN)
        .field("purpose", "logo")
        .attach("file", media.png(), "logo.png")
      expect(res.status).toBe(401)
      expect(await storedFiles()).toEqual([])
    })

    test("a request from another origin is refused", async () => {
      const res = await request(app)
        .put("/api/appearance/branding")
        .set("Origin", "http://evil.example")
        .set("Cookie", cookie)
        .send({ siteName: "Hacked", logoMediaId: null })
      expect(res.status).toBe(403)
    })
  })

  describe("uploads", () => {
    test("stores a logo under a random name and serves it safely", async () => {
      const res = await upload(
        cookie,
        "logo",
        media.png(),
        "My Logo.png",
        "image/png",
      )
      expect(res.status).toBe(201)
      expect(res.body.media).toMatchObject({
        kind: "image",
        mimeType: "image/png",
      })
      expect(res.body.media.url).toMatch(
        /^\/api\/appearance\/media\/[0-9a-f]{32}\.png$/,
      )
      expect(res.body.media.url).not.toContain("Logo")

      const file = await request(app).get(res.body.media.url)
      expect(file.status).toBe(200)
      expect(file.headers["content-type"]).toBe("image/png")
      expect(file.headers["x-content-type-options"]).toBe("nosniff")
      expect(file.headers["content-security-policy"]).toContain("sandbox")
      expect(file.headers["cache-control"]).toContain("immutable")
    })

    test.each([
      ["image/png", "png", () => media.png()],
      ["image/jpeg", "jpg", () => media.jpeg()],
      ["image/webp", "webp", () => media.webp()],
      ["image/gif", "gif", () => media.gif()],
      ["video/mp4", "mp4", () => media.mp4()],
      ["video/webm", "webm", () => media.webm()],
    ])("accepts a %s background", async (mime, extension, build) => {
      const res = await upload(
        cookie,
        "background",
        build(),
        `bg.${extension}`,
        mime,
      )
      expect(res.status).toBe(201)
      expect(res.body.media.url).toMatch(new RegExp(`\\.${extension}$`))
    })

    test("the content decides the type, not the name or the header", async () => {
      const res = await upload(
        cookie,
        "background",
        media.png(),
        "movie.mp4",
        "video/mp4",
      )
      expect(res.status).toBe(201)
      expect(res.body.media.mimeType).toBe("image/png")
      expect(res.body.media.url).toMatch(/\.png$/)
    })

    test.each([
      [
        "a program renamed to .png",
        Buffer.from("MZ".padEnd(64, "A")),
        "x.png",
        "image/png",
      ],
      [
        "an SVG",
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg"/>'.padEnd(64, " "),
        ),
        "x.svg",
        "image/svg+xml",
      ],
      [
        "a text file",
        Buffer.from("just some words".padEnd(64, ".")),
        "x.txt",
        "text/plain",
      ],
    ])("rejects %s", async (_name, buffer, filename, type) => {
      const res = await upload(cookie, "background", buffer, filename, type)
      expect(res.status).toBe(415)
      expect(await storedFiles()).toEqual([])
    })

    test("a logo cannot be a video or a GIF", async () => {
      const video = await upload(
        cookie,
        "logo",
        media.mp4(),
        "l.mp4",
        "video/mp4",
      )
      const gif = await upload(
        cookie,
        "logo",
        media.gif(),
        "l.gif",
        "image/gif",
      )
      expect(video.status).toBe(415)
      expect(gif.status).toBe(415)
    })

    test("enforces the size limit for each kind of file", async () => {
      const logo = await upload(cookie, "logo", media.png(2 * MB + 1), "l.png")
      const image = await upload(
        cookie,
        "background",
        media.jpeg(5 * MB + 1),
        "b.jpg",
      )
      const video = await upload(
        cookie,
        "background",
        media.mp4(15 * MB + 1),
        "b.mp4",
      )
      expect([logo.status, image.status, video.status]).toEqual([413, 413, 413])

      const largestAllowed = await upload(
        cookie,
        "background",
        media.mp4(15 * MB),
        "b.mp4",
      )
      expect(largestAllowed.status).toBe(201)
    })

    test("needs a purpose and a file", async () => {
      expect(
        (await upload(cookie, undefined, media.png(), "a.png")).status,
      ).toBe(400)
      expect(
        (await upload(cookie, "avatar", media.png(), "a.png")).status,
      ).toBe(400)
      expect((await upload(cookie, "logo", null)).status).toBe(400)
    })

    test("only accepts multipart bodies", async () => {
      const res = await request(app)
        .post("/api/appearance/media")
        .set("Origin", ORIGIN)
        .set("Cookie", cookie)
        .send({ purpose: "logo" })
      expect(res.status).toBe(415)
    })

    test("rejects a second file in the same request", async () => {
      const res = await request(app)
        .post("/api/appearance/media")
        .set("Origin", ORIGIN)
        .set("Cookie", cookie)
        .field("purpose", "background")
        .attach("file", media.png(), "a.png")
        .attach("file", media.png(), "b.png")
      expect(res.status).toBe(400)
    })
  })

  describe("serving files", () => {
    test("supports range requests so videos can seek", async () => {
      const uploaded = await upload(
        cookie,
        "background",
        media.mp4(1000),
        "v.mp4",
      )
      const res = await request(app)
        .get(uploaded.body.media.url)
        .set("Range", "bytes=0-99")
      expect(res.status).toBe(206)
      expect(res.headers["content-range"]).toBe("bytes 0-99/1000")
    })

    test.each([
      "/api/appearance/media/..%2F..%2Fetc%2Fpasswd",
      "/api/appearance/media/..%2f.env",
      "/api/appearance/media/notes.txt",
      "/api/appearance/media/ABCDEF0123456789ABCDEF0123456789.png",
      "/api/appearance/media/0123456789abcdef0123456789abcdef.svg",
    ])("refuses %s", async (url) => {
      const res = await request(app).get(url)
      expect(res.status).toBe(404)
    })

    test("answers 416 for a range outside the file", async () => {
      const uploaded = await upload(
        cookie,
        "background",
        media.mp4(1000),
        "v.mp4",
      )
      const res = await request(app)
        .get(uploaded.body.media.url)
        .set("Range", "bytes=5000-6000")
      expect(res.status).toBe(416)
      expect(res.headers["content-range"]).toBe("bytes */1000")
    })

    test("answers 404 for a well-formed name that does not exist", async () => {
      const res = await request(app).get(
        "/api/appearance/media/0123456789abcdef0123456789abcdef.png",
      )
      expect(res.status).toBe(404)
      expect(res.body.success).toBe(false)
    })
  })

  describe("branding", () => {
    test("saves a name and logo and shows them publicly", async () => {
      const logo = await upload(cookie, "logo", media.png(), "l.png")
      const res = await put(cookie, "/api/appearance/branding", {
        siteName: "  Café Wi-Fi  ",
        logoMediaId: logo.body.media.id,
      })
      expect(res.status).toBe(200)
      expect(res.body.branding.siteName).toBe("Café Wi-Fi")
      expect(res.body.branding.logo.url).toBe(logo.body.media.url)

      const publicView = await request(app).get("/api/appearance")
      expect(publicView.body.branding.siteName).toBe("Café Wi-Fi")
    })

    test("null resets the name and logo to the defaults", async () => {
      const logo = await upload(cookie, "logo", media.png(), "l.png")
      await put(cookie, "/api/appearance/branding", {
        siteName: "Temp",
        logoMediaId: logo.body.media.id,
      })
      const res = await put(cookie, "/api/appearance/branding", {
        siteName: null,
        logoMediaId: null,
      })
      expect(res.body.branding).toEqual({ siteName: null, logo: null })
    })

    test.each([
      ["an empty name", { siteName: "   ", logoMediaId: null }],
      [
        "a name that is too long",
        { siteName: "x".repeat(61), logoMediaId: null },
      ],
      [
        "a name with markup",
        { siteName: "<script>alert(1)</script>", logoMediaId: null },
      ],
      [
        "a name with a control character",
        { siteName: "Bad\u0007Name", logoMediaId: null },
      ],
      ["a name that is not text", { siteName: 42, logoMediaId: null }],
      ["a fractional logo id", { siteName: "A", logoMediaId: 1.5 }],
      ["an unknown field", { siteName: "A", logoMediaId: null, isAdmin: true }],
      ["a missing field", { siteName: "A" }],
    ])("rejects %s", async (_name, body) => {
      const res = await put(cookie, "/api/appearance/branding", body)
      expect(res.status).toBe(400)
    })

    test("rejects a logo that does not exist or is a background file", async () => {
      const background = await upload(
        cookie,
        "background",
        media.png(),
        "b.png",
      )
      const missing = await put(cookie, "/api/appearance/branding", {
        siteName: "A",
        logoMediaId: 99999,
      })
      const wrongPurpose = await put(cookie, "/api/appearance/branding", {
        siteName: "A",
        logoMediaId: background.body.media.id,
      })
      expect(missing.status).toBe(400)
      expect(wrongPurpose.status).toBe(400)
    })

    test("deletes the previous logo file once it is replaced", async () => {
      const first = await upload(cookie, "logo", media.png(), "1.png")
      await put(cookie, "/api/appearance/branding", {
        siteName: "A",
        logoMediaId: first.body.media.id,
      })
      const second = await upload(cookie, "logo", media.jpeg(), "2.jpg")
      await put(cookie, "/api/appearance/branding", {
        siteName: "A",
        logoMediaId: second.body.media.id,
      })

      const files = await storedFiles()
      expect(files).toHaveLength(1)
      expect(second.body.media.url).toContain(files[0])
      expect((await request(app).get(first.body.media.url)).status).toBe(404)
    })
  })

  describe("page appearance", () => {
    test("saves theme, overlay and desktop and mobile backgrounds", async () => {
      const desktop = await upload(cookie, "background", media.mp4(), "d.mp4")
      const mobile = await upload(cookie, "background", media.webp(), "m.webp")
      const res = await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        backgroundDesktopMediaId: desktop.body.media.id,
        backgroundMobileMediaId: mobile.body.media.id,
      })
      expect(res.status).toBe(200)
      expect(res.body.pages.customer).toMatchObject({
        themeMode: "dark",
        accentColor: "#0f766e",
        overlayOpacity: 40,
        overlayBlur: 8,
      })
      expect(res.body.pages.customer.backgroundDesktop.kind).toBe("video")
      expect(res.body.pages.customer.backgroundMobile.kind).toBe("image")
      expect(res.body.pages.admin.backgroundDesktop).toBeNull()
    })

    test("the Customer and Admin pages are saved separately", async () => {
      await put(cookie, "/api/appearance/pages/admin", {
        ...validPage,
        themeMode: "light",
        accentColor: null,
      })
      const res = await request(app).get("/api/appearance")
      expect(res.body.pages.admin.themeMode).toBe("light")
      expect(res.body.pages.admin.accentColor).toBeNull()
      expect(res.body.pages.customer.themeMode).toBe("system")
    })

    test("updating a page twice keeps a single row", async () => {
      await put(cookie, "/api/appearance/pages/customer", validPage)
      await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        themeMode: "light",
      })
      const [rows] = await pool.query(
        "SELECT COUNT(*) AS total FROM page_appearance",
      )
      expect(rows[0].total).toBe(1)
    })

    test.each([
      ["an unknown theme mode", { themeMode: "neon" }],
      ["a color without a hash", { accentColor: "0f766e" }],
      ["a short color", { accentColor: "#fff" }],
      ["a color with extra characters", { accentColor: "#0f766e;color:red" }],
      ["an overlay above 90", { overlayOpacity: 91 }],
      ["a negative overlay", { overlayOpacity: -1 }],
      ["a blur above 24", { overlayBlur: 25 }],
      ["a fractional blur", { overlayBlur: 2.5 }],
      ["a string number", { overlayOpacity: "40" }],
      ["an unknown field", { isAdmin: true }],
    ])("rejects %s", async (_name, change) => {
      const res = await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        ...change,
      })
      expect(res.status).toBe(400)
    })

    test("rejects an unknown page", async () => {
      const res = await put(cookie, "/api/appearance/pages/kitchen", validPage)
      expect(res.status).toBe(400)
    })

    test("rejects a logo used as a background and a missing file", async () => {
      const logo = await upload(cookie, "logo", media.png(), "l.png")
      const wrongPurpose = await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        backgroundDesktopMediaId: logo.body.media.id,
      })
      const missing = await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        backgroundMobileMediaId: 99999,
      })
      expect(wrongPurpose.status).toBe(400)
      expect(missing.status).toBe(400)
    })

    test("removes replaced backgrounds but keeps ones still in use", async () => {
      const shared = await upload(cookie, "background", media.png(), "s.png")
      const old = await upload(cookie, "background", media.gif(), "o.gif")
      await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        backgroundDesktopMediaId: shared.body.media.id,
        backgroundMobileMediaId: old.body.media.id,
      })
      // The Admin page also uses the shared file.
      await put(cookie, "/api/appearance/pages/admin", {
        ...validPage,
        backgroundDesktopMediaId: shared.body.media.id,
      })
      // Customer now drops both files.
      await put(cookie, "/api/appearance/pages/customer", validPage)

      expect((await request(app).get(old.body.media.url)).status).toBe(404)
      expect((await request(app).get(shared.body.media.url)).status).toBe(200)
    })
  })

  describe("clean-up of unused uploads", () => {
    test("removes old unreferenced files and keeps recent or used ones", async () => {
      const stale = await upload(cookie, "background", media.png(), "stale.png")
      const recent = await upload(
        cookie,
        "background",
        media.png(),
        "recent.png",
      )
      const used = await upload(cookie, "background", media.png(), "used.png")
      await put(cookie, "/api/appearance/pages/customer", {
        ...validPage,
        backgroundDesktopMediaId: used.body.media.id,
      })
      await pool.execute(
        "UPDATE appearance_media SET created_at = (CURRENT_TIMESTAMP - INTERVAL 3 HOUR) WHERE id IN (?, ?)",
        [stale.body.media.id, used.body.media.id],
      )

      await deleteStaleUploads()

      expect((await request(app).get(stale.body.media.url)).status).toBe(404)
      expect((await request(app).get(recent.body.media.url)).status).toBe(200)
      expect((await request(app).get(used.body.media.url)).status).toBe(200)
    })

    test("a file already missing from disk does not break the clean-up", async () => {
      const gone = await upload(cookie, "background", media.png(), "gone.png")
      await fs.unlink(
        path.join(UPLOAD_DIR, gone.body.media.url.split("/").pop()),
      )
      await pool.execute(
        "UPDATE appearance_media SET created_at = (CURRENT_TIMESTAMP - INTERVAL 3 HOUR)",
      )
      await expect(deleteStaleUploads()).resolves.toBeUndefined()
      const [rows] = await pool.query(
        "SELECT COUNT(*) AS total FROM appearance_media",
      )
      expect(rows[0].total).toBe(0)
    })
  })
})
