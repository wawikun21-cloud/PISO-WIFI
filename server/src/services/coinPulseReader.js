// Reads pulses from the coin acceptor (Allan 1239A pulse output) on a GPIO
// pin and turns each burst of pulses into one coin value in pesos.
//
// Disabled unless COIN_GPIO_LINE is set, so nothing changes on a machine
// without the hardware. Configuration (all optional except the line):
//   COIN_GPIO_CHIP         gpiochip name, default "gpiochip0"
//   COIN_GPIO_LINE         line offset on that chip (e.g. 7 for PA7 on the H3)
//   COIN_GPIO_EDGE         "falling" (default) or "rising"
//   COIN_PULSE_MAP         pulses -> pesos, default "1:1,5:5,10:10,20:20"
//   COIN_PULSE_GAP_MS      silence that ends a burst, default 400
//   COIN_PULSE_DEBOUNCE_MS pulses closer than this are one pulse, default 15
const { spawn, execFile } = require("node:child_process")

const DEFAULT_PULSE_MAP = "1:1,5:5,10:10,20:20"

function parsePulseMap(text = DEFAULT_PULSE_MAP) {
  const map = new Map()
  for (const part of String(text).split(",")) {
    const [pulses, pesos] = part.split(":").map((value) => Number(value.trim()))
    if (Number.isInteger(pulses) && Number.isInteger(pesos) && pulses > 0 && pesos > 0) {
      map.set(pulses, pesos)
    }
  }
  if (map.size === 0) {
    throw new Error(`COIN_PULSE_MAP is not valid: "${text}"`)
  }
  return map
}

// Groups pulses into bursts. A burst ends after `gapMs` without a pulse; the
// number of pulses in it is looked up in `pulseMap` to get the coin value.
function createPulseAccumulator({
  pulseMap,
  gapMs = 400,
  debounceMs = 15,
  onCoin,
  onUnknown = () => {},
  now = () => Date.now(),
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let count = 0
  let lastPulseAt = -Infinity
  let timer = null

  function flush() {
    timer = null
    const pulses = count
    count = 0
    if (pulses === 0) return
    const pesos = pulseMap.get(pulses)
    if (pesos) onCoin(pesos, pulses)
    else onUnknown(pulses)
  }

  function pulse() {
    const at = now()
    if (at - lastPulseAt < debounceMs) return
    lastPulseAt = at
    count += 1
    if (timer) clearTimer(timer)
    timer = setTimer(flush, gapMs)
  }

  function stop() {
    if (timer) clearTimer(timer)
    timer = null
    count = 0
  }

  return { pulse, flush, stop }
}

function detectGpiomonMajor() {
  return new Promise((resolve) => {
    execFile("gpiomon", ["--version"], (error, stdout) => {
      if (error) return resolve(null)
      const match = /v?(\d+)\.\d+/.exec(String(stdout))
      resolve(match ? Number(match[1]) : 1)
    })
  })
}

function buildGpiomonArgs(major, { chip, line, edge }) {
  if (major >= 2) {
    return ["-e", edge, "-c", chip, String(line)]
  }
  return [edge === "rising" ? "--rising-edge" : "--falling-edge", chip, String(line)]
}

let child = null
let stopped = false
let accumulator = null

async function startCoinPulseReader({ onCoin, log = console }) {
  const line = process.env.COIN_GPIO_LINE
  if (line === undefined || line === "") {
    return { enabled: false }
  }
  if (!/^\d+$/.test(line)) {
    log.error(`[CoinReader] COIN_GPIO_LINE must be a number, got "${line}". Reader disabled.`)
    return { enabled: false }
  }

  const chip = process.env.COIN_GPIO_CHIP || "gpiochip0"
  const edge = process.env.COIN_GPIO_EDGE === "rising" ? "rising" : "falling"
  let pulseMap
  try {
    pulseMap = parsePulseMap(process.env.COIN_PULSE_MAP || DEFAULT_PULSE_MAP)
  } catch (error) {
    log.error(`[CoinReader] ${error.message}. Reader disabled.`)
    return { enabled: false }
  }

  const major = await detectGpiomonMajor()
  if (major === null) {
    log.error("[CoinReader] 'gpiomon' not found. Install it with: sudo apt install gpiod. Reader disabled.")
    return { enabled: false }
  }

  accumulator = createPulseAccumulator({
    pulseMap,
    gapMs: Number(process.env.COIN_PULSE_GAP_MS) || 400,
    debounceMs: Number(process.env.COIN_PULSE_DEBOUNCE_MS) || 15,
    onCoin: (pesos, pulses) => {
      log.log(`[CoinReader] ${pulses} pulse(s) = P${pesos}`)
      onCoin(pesos)
    },
    onUnknown: (pulses) =>
      log.warn(`[CoinReader] ${pulses} pulse(s) do not match COIN_PULSE_MAP, ignored.`),
  })

  stopped = false
  const launch = () => {
    child = spawn("gpiomon", buildGpiomonArgs(major, { chip, line, edge }), {
      stdio: ["ignore", "pipe", "pipe"],
    })
    let buffer = ""
    child.stdout.on("data", (chunk) => {
      buffer += chunk.toString()
      const lines = buffer.split("\n")
      buffer = lines.pop()
      for (const entry of lines) {
        if (entry.trim()) accumulator.pulse()
      }
    })
    child.stderr.on("data", (chunk) => log.error(`[CoinReader] gpiomon: ${chunk.toString().trim()}`))
    child.on("error", (error) => log.error(`[CoinReader] cannot start gpiomon: ${error.message}`))
    child.on("exit", (code) => {
      child = null
      if (!stopped) {
        log.error(`[CoinReader] gpiomon exited (${code}); restarting in 5s.`)
        setTimeout(() => !stopped && !child && launch(), 5000).unref?.()
      }
    })
  }
  launch()
  log.log(`[CoinReader] listening on ${chip} line ${line} (${edge} edge, gpiod v${major})`)
  return { enabled: true }
}

function stopCoinPulseReader() {
  stopped = true
  accumulator?.stop()
  if (child) {
    child.kill("SIGTERM")
    child = null
  }
}

module.exports = {
  parsePulseMap,
  createPulseAccumulator,
  buildGpiomonArgs,
  startCoinPulseReader,
  stopCoinPulseReader,
}
