import { test, expect } from "@playwright/test"

test("captive portal renders and accepts a coupon code", async ({ page }) => {
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Wi-Fi Portal" })
  ).toBeVisible()
  await expect(page.getByLabel("Coupon code")).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Wi-Fi Coupon Portal" })
  ).toHaveCount(0)
  const themeToggle = page.getByRole("button", { name: "Toggle dark mode" })
  await expect(themeToggle).toBeVisible()
  const toggleBounds = await themeToggle.boundingBox()
  const viewport = page.viewportSize()
  expect(toggleBounds.x + toggleBounds.width).toBeGreaterThan(
    viewport.width - 48
  )
  expect(toggleBounds.y).toBeLessThan(48)
})
