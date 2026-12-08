const {
  parsePulseMap,
  createPulseAccumulator,
  buildGpiomonArgs,
} = require("../src/services/coinPulseReader")

function makeAccumulator(options = {}) {
  let time = 0
  const timers = []
  const coins = []
  const unknown = []
  const acc = createPulseAccumulator({
    pulseMap: parsePulseMap(options.map),
    gapMs: 400,
    debounceMs: 15,
    onCoin: (pesos) => coins.push(pesos),
    onUnknown: (pulses) => unknown.push(pulses),
    now: () => time,
    setTimer: (fn) => {
      timers.push(fn)
      return timers.length - 1
    },
    clearTimer: (id) => {
      timers[id] = null
    },
  })
  return {
    acc,
    coins,
    unknown,
    pulses(count, spacing = 60) {
      for (let i = 0; i < count; i++) {
        time += spacing
        acc.pulse()
      }
    },
    endBurst() {
      time += 500
      const last = timers[timers.length - 1]
      if (last) last()
    },
  }
}

describe("coin pulse accumulator", () => {
  test("turns a burst of pulses into one coin value", () => {
    const t = makeAccumulator()
    t.pulses(5)
    expect(t.coins).toEqual([])
    t.endBurst()
    expect(t.coins).toEqual([5])
  })

  test("counts separate coins separately", () => {
    const t = makeAccumulator()
    t.pulses(1)
    t.endBurst()
    t.pulses(10)
    t.endBurst()
    expect(t.coins).toEqual([1, 10])
  })

  test("ignores a burst that matches no coin", () => {
    const t = makeAccumulator()
    t.pulses(3)
    t.endBurst()
    expect(t.coins).toEqual([])
    expect(t.unknown).toEqual([3])
  })

  test("debounces contact bounce", () => {
    const t = makeAccumulator()
    t.pulses(1, 60)
    t.pulses(1, 5) // 5ms later: bounce, not a new pulse
    t.endBurst()
    expect(t.coins).toEqual([1])
  })

  test("uses a custom pulse map", () => {
    const t = makeAccumulator({ map: "1:1,2:5,3:10,4:20" })
    t.pulses(2)
    t.endBurst()
    expect(t.coins).toEqual([5])
  })

  test("rejects an invalid pulse map", () => {
    expect(() => parsePulseMap("nonsense")).toThrow()
  })

  test("builds gpiomon arguments for libgpiod v1 and v2", () => {
    const opts = { chip: "gpiochip0", line: "7", edge: "falling" }
    expect(buildGpiomonArgs(1, opts)).toEqual(["--falling-edge", "gpiochip0", "7"])
    expect(buildGpiomonArgs(2, opts)).toEqual(["-e", "falling", "-c", "gpiochip0", "7"])
  })
})
