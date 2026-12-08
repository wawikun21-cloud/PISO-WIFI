const { checkIp } = require("../src/controllers/coinSlotController")

function checkClientIp(remoteAddress, headers = {}) {
  const req = {
    socket: remoteAddress === undefined ? {} : { remoteAddress },
    headers,
  }
  const res = { json: jest.fn((body) => body) }

  checkIp(req, res)
  return res.json.mock.calls[0][0]
}

describe("coin slot client IP check", () => {
  test("allows an IPv4 client in the PisoWiFi subnet", () => {
    expect(checkClientIp("10.0.0.100")).toEqual({
      success: true,
      allowed: true,
      clientIp: "10.0.0.100",
      message: "Connected to Pisowifi network",
    })
  })

  test("normalizes IPv4-mapped IPv6 client addresses", () => {
    const result = checkClientIp("::ffff:10.0.0.100")

    expect(result.allowed).toBe(true)
    expect(result.clientIp).toBe("10.0.0.100")
  })

  test.each(["192.168.1.20", "10.0.1.10", "::1"])(
    "rejects client address %s outside the PisoWiFi IPv4 subnet",
    (remoteAddress) => {
      expect(checkClientIp(remoteAddress).allowed).toBe(false)
    },
  )

  test("rejects a missing client address", () => {
    const result = checkClientIp(undefined)

    expect(result.allowed).toBe(false)
    expect(result.clientIp).toBeNull()
    expect(result.message).toMatch(/Unable to determine/)
  })

  test("does not allow a forged forwarded address to override the socket", () => {
    const result = checkClientIp("192.168.1.20", {
      "x-forwarded-for": "10.0.0.100",
    })

    expect(result.allowed).toBe(false)
    expect(result.clientIp).toBe("192.168.1.20")
  })

  test("rejects invalid addresses", () => {
    const result = checkClientIp("not-an-ip")

    expect(result.allowed).toBe(false)
    expect(result.clientIp).toBeNull()
  })
})
