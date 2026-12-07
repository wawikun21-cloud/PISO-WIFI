import { test, expect } from "@playwright/test"
import { Buffer } from "node:buffer"

// The pages talk to the API on another port, so every mocked answer needs
// CORS headers for the browser to accept it.
const CORS = {
  "access-control-allow-origin": "http://127.0.0.1:5173",
  "access-control-allow-credentials": "true",
}

function json(route, body, status = 200) {
  return route.fulfill({
    status,
    headers: CORS,
    contentType: "application/json",
    body: JSON.stringify(body),
  })
}

const page0 = {
  themeMode: "system",
  accentColor: null,
  overlayOpacity: 0,
  overlayBlur: 0,
  backgroundDesktop: null,
  backgroundMobile: null,
}

function image(name, mimeType = "image/png") {
  return {
    id: 1,
    url: `/api/appearance/media/${name}`,
    kind: "image",
    mimeType,
  }
}

function appearance(overrides = {}) {
  return {
    success: true,
    branding: { siteName: null, logo: null },
    pages: { customer: page0, admin: page0 },
    ...overrides,
  }
}

// A 1x1 PNG, used as the answer to every media request.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
)

async function mockAppearance(page, body) {
  await page.route("**/api/appearance", (route) => json(route, body))
  await page.route("**/api/appearance/media/**", (route) =>
    route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "image/png",
      body: PIXEL,
    })
  )
}

test.describe("Customer page appearance", () => {
  test("shows the saved name, logo, accent color and starting mode", async ({
    page,
  }) => {
    await mockAppearance(
      page,
      appearance({
        branding: { siteName: "Cafe Wi-Fi", logo: image("logo.png") },
        pages: {
          customer: { ...page0, themeMode: "dark", accentColor: "#4338ca" },
          admin: page0,
        },
      })
    )
    await page.goto("/")

    await expect(
      page.getByRole("heading", { name: "Cafe Wi-Fi", level: 1 })
    ).toBeVisible()
    await expect(page).toHaveTitle("Cafe Wi-Fi")
    await expect(page.locator("html")).toHaveClass(/dark/)
    await expect(page.locator("html")).toHaveCSS("--primary", "#4338ca")
    await expect(page.locator("main img").first()).toHaveAttribute(
      "src",
      /\/api\/appearance\/media\/logo\.png$/
    )
  })

  test("a visitor's own light/dark choice beats the admin default", async ({
    page,
  }) => {
    await mockAppearance(
      page,
      appearance({
        pages: { customer: { ...page0, themeMode: "dark" }, admin: page0 },
      })
    )
    await page.addInitScript(() => localStorage.setItem("theme", "light"))
    await page.goto("/")
    await expect(page.getByLabel("Coupon code")).toBeVisible()
    await expect(page.locator("html")).not.toHaveClass(/dark/)
  })

  test("uses the desktop background on wide screens and the mobile one on phones", async ({
    page,
  }) => {
    await mockAppearance(
      page,
      appearance({
        pages: {
          customer: {
            ...page0,
            backgroundDesktop: image("desktop.png"),
            backgroundMobile: image("mobile.png"),
          },
          admin: page0,
        },
      })
    )
    const background = page.getByTestId("page-background").locator("img")

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/")
    await expect(background).toHaveAttribute("src", /desktop\.png$/)

    await page.setViewportSize({ width: 390, height: 800 })
    await expect(background).toHaveAttribute("src", /mobile\.png$/)
  })

  test("falls back to the only background that exists", async ({ page }) => {
    await mockAppearance(
      page,
      appearance({
        pages: {
          customer: { ...page0, backgroundMobile: image("only-mobile.png") },
          admin: page0,
        },
      })
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/")
    await expect(
      page.getByTestId("page-background").locator("img")
    ).toHaveAttribute("src", /only-mobile\.png$/)
  })

  test("hides animated GIF backgrounds when reduced motion is on", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await mockAppearance(
      page,
      appearance({
        pages: {
          customer: {
            ...page0,
            backgroundDesktop: image("loop.gif", "image/gif"),
          },
          admin: page0,
        },
      })
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/")
    await expect(page.getByLabel("Coupon code")).toBeVisible()
    await expect(page.getByTestId("page-background")).toHaveCount(0)
  })

  test("still works when the appearance settings cannot be loaded", async ({
    page,
  }) => {
    await page.route("**/api/appearance", (route) =>
      json(route, { success: false, message: "down" }, 500)
    )
    await page.goto("/")
    await expect(
      page.getByRole("heading", { name: "Wi-Fi Portal", level: 1 })
    ).toBeVisible()
    await expect(page.getByTestId("page-background")).toHaveCount(0)
  })
})

test.describe("Admin appearance page", () => {
  async function signIn(page) {
    await page.route("**/api/auth/me", (route) =>
      json(route, { success: true, admin: { id: 1, username: "admin" } })
    )
  }

  test("sends people who are not logged in to the login page", async ({
    page,
  }) => {
    await mockAppearance(page, appearance())
    await page.route("**/api/auth/me", (route) =>
      json(route, { success: false, message: "no" }, 401)
    )
    await page.goto("/admin/appearance")
    await expect(page).toHaveURL(/\/login/)
  })

  test("uploads a logo, rejects a wrong file type and saves the branding", async ({
    page,
  }) => {
    await signIn(page)
    await mockAppearance(page, appearance())
    let uploadedPurpose = null
    await page.route("**/api/appearance/media", (route) => {
      if (route.request().method() !== "POST") {
        return route.fallback()
      }
      uploadedPurpose = route
        .request()
        .postData()
        ?.includes('name="purpose"\r\n\r\nlogo')
      return json(route, { success: true, media: image("new-logo.png") }, 201)
    })
    let savedBody = null
    await page.route("**/api/appearance/branding", (route) => {
      savedBody = route.request().postDataJSON()
      return json(
        route,
        appearance({
          branding: { siteName: "Cafe Wi-Fi", logo: image("new-logo.png") },
        })
      )
    })

    await page.goto("/admin/appearance")
    await expect(
      page.getByRole("heading", { name: "Appearance", level: 1 })
    ).toBeVisible()
    const save = page.getByRole("button", { name: "Save branding" })
    await expect(save).toBeDisabled()

    await page.getByLabel("Name", { exact: true }).fill("Cafe Wi-Fi")
    await expect(save).toBeEnabled()

    await page.getByLabel("Logo", { exact: true }).setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello"),
    })
    await expect(page.getByRole("alert")).toContainText("not allowed")

    await page.getByLabel("Logo", { exact: true }).setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: PIXEL,
    })
    await expect(page.getByAltText("Logo preview")).toBeVisible()
    expect(uploadedPurpose).toBe(true)

    await save.click()
    await expect(page.getByText("Branding saved.")).toBeVisible()
    expect(savedBody).toEqual({ siteName: "Cafe Wi-Fi", logoMediaId: 1 })
    await expect(save).toBeDisabled()
  })

  test("saves the page style the administrator chose", async ({ page }) => {
    await signIn(page)
    await mockAppearance(page, appearance())
    let savedUrl = null
    let savedBody = null
    await page.route("**/api/appearance/pages/*", (route) => {
      savedUrl = route.request().url()
      savedBody = route.request().postDataJSON()
      return json(route, appearance())
    })

    await page.goto("/admin/appearance")
    const main = page.getByRole("main")
    await main.getByLabel("Dark", { exact: true }).check({ force: true })
    await main.getByRole("button", { name: "Indigo" }).click()
    await main.getByLabel("Overlay strength").fill("40")
    await main.getByLabel("Background blur").fill("8")

    await expect(page.getByTestId("appearance-preview")).toHaveClass(/dark/)
    await page.getByRole("button", { name: "Save Customer page" }).click()

    await expect.poll(() => savedUrl).toMatch(/\/pages\/customer$/)
    expect(savedBody).toEqual({
      themeMode: "dark",
      accentColor: "#4338ca",
      overlayOpacity: 40,
      overlayBlur: 8,
      backgroundDesktopMediaId: null,
      backgroundMobileMediaId: null,
    })
  })

  test("keeps unsaved changes for each page when switching between them", async ({
    page,
  }) => {
    await signIn(page)
    await mockAppearance(page, appearance())
    await page.goto("/admin/appearance")
    const main = page.getByRole("main")

    await main.getByLabel("Dark", { exact: true }).check({ force: true })
    await main.getByLabel("Admin pages", { exact: true }).check({ force: true })
    await expect(main.getByLabel("Match device", { exact: true })).toBeChecked()

    await main
      .getByLabel("Customer page", { exact: true })
      .check({ force: true })
    await expect(main.getByLabel("Dark", { exact: true })).toBeChecked()
  })

  test("rejects an invalid hex color without changing the draft", async ({
    page,
  }) => {
    await signIn(page)
    await mockAppearance(page, appearance())
    await page.goto("/admin/appearance")
    await page.getByLabel("Custom color as hex code").fill("#12")
    await expect(page.getByRole("alert")).toContainText("hex color")
    await expect(
      page.getByRole("button", { name: "Save Customer page" })
    ).toBeDisabled()
  })
})
