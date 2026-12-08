
const fs = require("fs/promises")
const { execFile } = require("child_process")

const MAC_PATTERN = /^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/
const MAX_DURATION_SECONDS = 30 * 86400
const HELPER = "/usr/local/sbin/pisowifi-allow-client"

const isLive = () => process.env.GATEWAY_MODE === "nftables"

function normalizeIp(ip = "") {
  return ip.replace(/^::ffff:/, "")
}

async function getClientMac(ip) {
  if (!isLive()) {
    return "02:00:00:00:00:01"
  }

  const clientIp = normalizeIp(ip)
  const table = await fs.readFile("/proc/net/arp", "utf8")

  for (const line of table.split("\n").slice(1)) {
    const [address, , flags, mac] = line.trim().split(/\s+/)

    if (address === clientIp && flags !== "0x0") {
      return MAC_PATTERN.test(mac) ? mac : null
    }
  }

  return null
}

function allowClient(mac, seconds) {
  if (!isLive()) {
    return Promise.resolve()
  }

  if (
    !MAC_PATTERN.test(mac) ||
    !Number.isInteger(seconds) ||
    seconds < 1 ||
    seconds > MAX_DURATION_SECONDS
  ) {
    return Promise.reject(
      new Error("Invalid MAC address or duration."),
    )
  }

  return new Promise((resolve, reject) => {
    execFile(
      "sudo",
      ["-n", HELPER, mac, String(seconds)],
      { timeout: 5000 },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new Error(
              stderr.trim() ||
              error.message ||
              "Firewall authorization failed.",
            ),
          )
          return
        }

        resolve()
      },
    )
  })
}

module.exports = {
  getClientMac,
  allowClient,
  normalizeIp,
}
