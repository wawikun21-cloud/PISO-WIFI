import { test, expect } from "@playwright/test"

test("protected admin route redirects without an authenticated admin", async ({
  page,
}) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/\/login/)
})

test("admin login page renders", async ({ page }) => {
  await page.goto("/login")
  await expect(page.getByRole("heading", { name: "Admin Login" })).toBeVisible()
  await expect(page.getByLabel("Username")).toBeVisible()
})
