const { resetDatabase, pool } = require("./helpers/db")
const {
  startCoinSession,
  getCoinSlotStatus,
  insertCoin,
  finalizeCoinSession,
  cancelCoinSession,
  registerCoin,
  requireInsertAccess,
} = require("../src/controllers/coinSlotController")
const { clearRatesCache } = require("../src/services/coinSessionService")

function makeReq(ip = "10.0.0.50", ua = "phone-A", body = {}) {
  return {
    ip,
    body,
    socket: { remoteAddress: ip },
    get: (name) => (name.toLowerCase() === "user-agent" ? ua : undefined),
  }
}

function call(handler, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      set() {},
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        resolve({ status: this.statusCode, body })
      },
    }
    Promise.resolve(handler(req, res)).catch(reject)
  })
}

async function endSession(req) {
  const status = await call(getCoinSlotStatus, req)
  if (status.body.isActive && status.body.pulseCount === 0) {
    await call(cancelCoinSession, req)
  }
}

beforeEach(async () => {
  await resetDatabase()
  await pool.query("TRUNCATE TABLE coin_transactions")
  await pool.query("TRUNCATE TABLE coin_denominations")
  await pool.query(
    "INSERT INTO coin_denominations (value_cents, duration_seconds, is_active) VALUES (100, 600, 1), (500, 3600, 1), (1000, 7200, 1), (2000, 18000, 1)",
  )
  clearRatesCache()
})

afterAll(async () => {
  await pool.end()
})

describe("coin slot session", () => {
  test("a started session shows up as locked by this client and exposes rates", async () => {
    const phone = makeReq()
    const started = await call(startCoinSession, phone)
    expect(started.body.lockAcquired).toBe(true)

    const status = await call(getCoinSlotStatus, phone)
    expect(status.body.isLocked).toBe(true)
    expect(status.body.isLockedByCurrentClient).toBe(true)
    expect(status.body.accepting).toBe(true)
    expect(status.body.rates[5]).toBe(3600)
    await endSession(phone)
  })

  test("hardware coins are counted, totalled and saved on finalize", async () => {
    const phone = makeReq()
    await call(startCoinSession, phone)
    expect(registerCoin(5, "hardware").ok).toBe(true)
    expect(registerCoin(1, "hardware").ok).toBe(true)
    expect(registerCoin(1, "hardware").ok).toBe(true)

    const status = await call(getCoinSlotStatus, phone)
    expect(status.body.pulseCount).toBe(7)
    expect(status.body.coinBreakdown).toEqual({ 1: 2, 5: 1, 10: 0, 20: 0 })
    expect(status.body.totalDuration).toBe(3600 + 1200)

    const done = await call(finalizeCoinSession, phone)
    expect(done.status).toBe(200)
    expect(done.body.totalPesos).toBe(7)
    expect(done.body.totalDuration).toBe(4800)

    const [tx] = await pool.query("SELECT * FROM coin_transactions")
    expect(tx).toHaveLength(1)
    expect(tx[0]).toMatchObject({ total_pesos: 7, total_seconds: 4800, coins_1: 2, coins_5: 1 })
    const [sessions] = await pool.query("SELECT * FROM wifi_sessions WHERE status = 'active'")
    expect(sessions).toHaveLength(1)
    expect(sessions[0].coupon_id).toBeNull()
    const seconds = (new Date(sessions[0].expires_at) - new Date(sessions[0].started_at)) / 1000
    expect(seconds).toBe(4800)

    const after = await call(getCoinSlotStatus, phone)
    expect(after.body.isActive).toBe(false)
  })

  test("a second purchase extends the existing session", async () => {
    const phone = makeReq()
    await call(startCoinSession, phone)
    registerCoin(5)
    await call(finalizeCoinSession, phone)
    await call(startCoinSession, phone)
    registerCoin(5)
    await call(finalizeCoinSession, phone)

    const [sessions] = await pool.query("SELECT started_at, expires_at FROM wifi_sessions ORDER BY id")
    expect(sessions).toHaveLength(2)
    const second = (new Date(sessions[1].expires_at) - new Date(sessions[0].expires_at)) / 1000
    expect(second).toBe(3600)
  })

  test("coins are ignored when nobody has pressed Insert Coin", () => {
    expect(registerCoin(5, "hardware")).toEqual({ ok: false, reason: "not_accepting" })
  })

  test("cancel is refused once coins are inserted", async () => {
    const phone = makeReq()
    await call(startCoinSession, phone)
    registerCoin(10)
    const cancel = await call(cancelCoinSession, phone)
    expect(cancel.status).toBe(409)
    const status = await call(getCoinSlotStatus, phone)
    expect(status.body.pulseCount).toBe(10)
    await call(finalizeCoinSession, phone)
  })

  test("finalize with no coins is refused and cancel works", async () => {
    const phone = makeReq()
    await call(startCoinSession, phone)
    const done = await call(finalizeCoinSession, phone)
    expect(done.status).toBe(400)
    expect((await call(cancelCoinSession, phone)).status).toBe(200)
  })

  test("another phone cannot take the lock or finalize someone else's coins", async () => {
    const a = makeReq("10.0.0.50", "phone-A")
    const b = makeReq("10.0.0.51", "phone-B")
    await call(startCoinSession, a)
    expect((await call(startCoinSession, b)).status).toBe(409)
    registerCoin(5)
    expect((await call(finalizeCoinSession, b)).status).toBe(403)
    await call(finalizeCoinSession, a)
  })

  test("the rate card is read from the admin's coin settings", async () => {
    await pool.query("UPDATE coin_denominations SET duration_seconds = 1800 WHERE value_cents = 500")
    clearRatesCache()
    const phone = makeReq()
    await call(startCoinSession, phone)
    registerCoin(5)
    const done = await call(finalizeCoinSession, phone)
    expect(done.body.totalDuration).toBe(1800)
  })

  test("the manual insert endpoint is for the Pi itself only", () => {
    const next = jest.fn()
    const deny = { status: jest.fn(() => deny), json: jest.fn() }
    requireInsertAccess({ socket: { remoteAddress: "10.0.0.50" } }, deny, next)
    expect(next).not.toHaveBeenCalled()
    expect(deny.status).toHaveBeenCalledWith(403)
    requireInsertAccess({ socket: { remoteAddress: "127.0.0.1" } }, deny, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  test("insert endpoint credits the active session", async () => {
    const phone = makeReq()
    await call(startCoinSession, phone)
    const res = await call(insertCoin, makeReq("127.0.0.1", "curl", { value: 20 }))
    expect(res.body.pulseCount).toBe(20)
    expect((await call(insertCoin, makeReq("127.0.0.1", "curl", { value: 3 }))).status).toBe(400)
    await call(finalizeCoinSession, phone)
  })

  test("the 30 second timer saves the coins instead of discarding them", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] })
    try {
      const phone = makeReq()
      await call(startCoinSession, phone)
      registerCoin(5)
      await jest.advanceTimersByTimeAsync(30500)
    } finally {
      jest.useRealTimers()
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
    const [tx] = await pool.query("SELECT * FROM coin_transactions")
    expect(tx).toHaveLength(1)
    const phone = makeReq()
    const status = await call(getCoinSlotStatus, phone)
    expect(status.body.isActive).toBe(false)
    expect(status.body.lastResult.totalPesos).toBe(5)
  })
})
