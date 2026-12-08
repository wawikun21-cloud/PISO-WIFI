import { test, expect } from "@playwright/test"

test("shows a connection-check error when the IP check request fails", async ({
  page,
}) => {
  let releaseRequest
  const requestGate = new Promise((resolve) => {
    releaseRequest = resolve
  })

  await page.route("**/api/coin-slot/check-ip", async (route) => {
    await requestGate
    await route.abort()
  })

  await page.goto("/")
  await page.getByRole("button", { name: "Insert Coins" }).click()

  await expect(page.getByText("Checking network connection…")).toBeVisible()
  releaseRequest()
  await expect(page.getByText("Failed to check connection")).toBeVisible()
})
