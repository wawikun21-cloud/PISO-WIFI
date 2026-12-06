const fs = require("fs/promises")
const { spawn } = require("child_process")

const MAC_PATTERN = /^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/
const SET = "inet pisowifi allowed"
const isLive = () => process.env.GATEWAY_MODE === "nftables"

function normalizeIp(ip = "") {
  return ip.replace(/^::ffff:/, "")
}

async function getClientMac(ip) {
  if (!isLive()) {
    return "02:00:00:00:00:01"
  }

  const table = await fs.readFile("/proc/net/arp", "utf8")
  for (const line of table.split("\n").slice(1)) {
    const [address, , flags, mac] = line.trim().split(/\s+/)
    if (address === normalizeIp(ip) && flags !== "0x0") {
      return MAC_PATTERN.test(mac) ? mac : null
    }
  }
  return null
}

function runNft(script) {
  return new Promise((resolve, reject) => {
    const processHandle = spawn("/usr/sbin/nft", ["-f", "-"], {
      timeout: 5000,
    })
    let stderr = ""
    processHandle.stderr.on("data", (chunk) => {
      stderr += chunk.toString()
    })
    processHandle.on("error", (error) => reject(error))
    processHandle.on("close", (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(stderr || `nft exited with code ${code}`))
      }
    })
    processHandle.stdin.end(script)
  })
}

async function allowClient(mac, seconds) {
  if (!isLive()) {
    return
  }
  if (!MAC_PATTERN.test(mac) || !Number.isInteger(seconds) || seconds < 1) {
    throw new Error("Invalid MAC address or duration.")
  }

  await runNft(
    `add element ${SET} { ${mac} }\n` +
      `delete element ${SET} { ${mac} }\n` +
      `add element ${SET} { ${mac} timeout ${seconds}s }\n`,
  )
}

module.exports = { getClientMac, allowClient, normalizeIp }
