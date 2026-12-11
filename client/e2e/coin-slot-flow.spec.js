import { test, expect } from "@playwright/test"

// Fake coin slot server so the flow can be tested without hardware.
async function mockCoinSlot(page) {
  const state = {
    active: false,
    pesos: 0,
    finalized: false,
    sessionId: "session_1",
  }
  const rates = { 1: 600, 5: 3600, 10: 7200, 20: 18000 }
  const json = (route, body, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    })

  const statusBody = () => ({
    success: true,
    isActive: state.active,
    accepting: state.active,
    pulseCount: state.pesos,
    totalPesos: state.pesos,
    coinBreakdown: { 1: 0, 5: state.pesos / 5, 10: 0, 20: 0 },
    rates,
    totalDuration: (state.pesos / 5) * 3600,
    formattedDuration: state.pesos ? "01:00:00" : "00:00:00",
    sessionId: state.active ? state.sessionId : null,
    lockExpiresAt: state.active
      ? new Date(Date.now() + 30000).toISOString()
      : null,
    timeRemaining: state.active ? 30 : 0,
    isLocked: state.active,
    isLockedByCurrentClient: state.active,
    lastResult: null,
  })

  await page.route("**/api/coin-slot/check-ip", (route) =>
    json(route, {
      success: true,
      allowed: true,
      clientIp: "10.0.0.50",
      message: "ok",
    })
  )
  await page.route("**/api/coin-slot/status", (route) =>
    json(route, statusBody())
  )
  await page.route("**/api/coin-slot/start", (route) => {
    state.active = true
    json(route, {
      success: true,
      lockAcquired: true,
      sessionId: state.sessionId,
      timeRemaining: 30,
      lockExpiresAt: new Date(Date.now() + 30000).toISOString(),
    })
  })
  await page.route("**/api/coin-slot/finalize", (route) => {
    state.finalized = true
    state.active = false
    json(route, {
      success: true,
      message: "Access granted!",
      sessionId: state.sessionId,
      totalPesos: state.pesos,
      formattedDuration: "01:00:00",
    })
  })
  return state
}

test("Insert Coin turns into DONE PAYING and stays there", async ({ page }) => {
  const state = await mockCoinSlot(page)
  await page.goto("/")
  await page.getByRole("button", { name: "Insert Coins" }).click()
  await page.getByRole("button", { name: "Insert Coin", exact: true }).click()

  const done = page.getByRole("button", { name: /DONE PAYING/ })
  await expect(done).toBeVisible()
  // Several polls later it must still be there (the bug sent it back to Insert Coin).
  await page.waitForTimeout(2500)
  await expect(done).toBeVisible()
  await expect(done).toBeDisabled()
  await expect(
    page.getByText("Insert a coin and DONE PAYING will turn on.")
  ).toBeVisible()

  // The acceptor reports a ₱5 coin.
  state.pesos = 5
  await expect(done).toBeEnabled({ timeout: 4000 })
  await expect(page.getByText("₱5", { exact: true }).first()).toBeVisible()
  await expect(page.getByText("01:00:00").first()).toBeVisible()
  await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled()

  await done.click()
  await expect.poll(() => state.finalized).toBe(true)
  await expect(
    page.getByText("₱5 paid. 01:00:00 of Wi-Fi added.")
  ).toBeVisible()
})
