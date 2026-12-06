// Timing for the cube loader. All the "feel" of the animation lives here so it
// can be tuned without touching the geometry or the React code.

export const CYCLE_SECONDS = 3.6

// Shape of the animation: cube -> tall bar -> lattice (rotating) -> tall bar
// -> cube. Between two keyframes every value eases smoothly.
const SMALL_SCALE = 0.55
const BAR_STRETCH = 1.65

const CUBE = { arm: 0, stretch: 0, scale: SMALL_SCALE }
const BAR = { arm: 0, stretch: BAR_STRETCH, scale: SMALL_SCALE }
const LATTICE = { arm: 1, stretch: 1, scale: 1 }

const KEYFRAMES = [
  { time: 0, ...CUBE },
  { time: 0.12, ...CUBE },
  { time: 0.5, ...BAR },
  { time: 0.7, ...BAR },
  { time: 1.05, ...LATTICE },
  { time: 2.6, ...LATTICE },
  { time: 2.95, ...BAR },
  { time: 3.15, ...BAR },
  { time: 3.5, ...CUBE },
  { time: CYCLE_SECONDS, ...CUBE },
]

// The camera turns 45 degrees (face view <-> corner view) every step, pausing
// briefly at each end. 12 steps fill one cycle, which keeps the loop seamless.
const STEP_SECONDS = 0.3
const STEP_RADIANS = Math.PI / 4

// A time inside the lattice phase, used for the still frame shown to people
// who prefer reduced motion.
export const STILL_FRAME_SECONDS = 1.8

function smoothStep(progress) {
  return progress * progress * (3 - 2 * progress)
}

export function getShapePose(elapsedSeconds) {
  const time = elapsedSeconds % CYCLE_SECONDS
  const nextIndex = KEYFRAMES.findIndex((keyframe) => keyframe.time > time)
  const next = KEYFRAMES[nextIndex === -1 ? KEYFRAMES.length - 1 : nextIndex]
  const previous = KEYFRAMES[Math.max(nextIndex - 1, 0)]

  const span = next.time - previous.time
  const progress = span > 0 ? smoothStep((time - previous.time) / span) : 1
  const blend = (from, to) => from + (to - from) * progress

  return {
    arm: blend(previous.arm, next.arm),
    stretch: blend(previous.stretch, next.stretch),
    scale: blend(previous.scale, next.scale),
  }
}

export function getCameraAngle(elapsedSeconds) {
  const steps = elapsedSeconds / STEP_SECONDS
  const wholeSteps = Math.floor(steps)
  return (wholeSteps + smoothStep(steps - wholeSteps)) * STEP_RADIANS
}
