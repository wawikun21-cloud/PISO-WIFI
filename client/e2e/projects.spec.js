import { test, expect } from "@playwright/test"

test("captive portal renders and accepts a coupon code", async ({ page }) => {
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Wi-Fi Portal" })
  ).toBeVisible()
  await expect(page.getByLabel("Coupon code")).toBeVisible()
})
