import { useEffect, useRef } from "react"
import { EYES, GRID, SPRITE_RUNS } from "./pixelSprite.js"
import { usePixelGaze } from "./usePixelGaze.js"

const BLINK_MS = 140

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
}

// A little pixel guy whose eyes follow the cursor. Purely decorative, so it is
// hidden from assistive tech. `reactKey` is any value that changes when
// something goes wrong (e.g. a failed sign-in): he shakes his head.
export function PixelCharacter({ reactKey = 0, className }) {
  const svgRef = useRef(null)
  const leftPupil = useRef(null)
  const rightPupil = useRef(null)
  const lids = useRef(null)
  const shakeTarget = useRef(null)

  usePixelGaze(svgRef, leftPupil, rightPupil)

  // Idle blink at irregular intervals.
  useEffect(() => {
    const node = lids.current
    if (!node || prefersReducedMotion()) return undefined
    let timer
    const schedule = () => {
      timer = setTimeout(() => {
        node.style.visibility = "visible"
        timer = setTimeout(() => {
          node.style.visibility = "hidden"
          schedule()
        }, BLINK_MS)
      }, 2500 + Math.random() * 3500)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [])

  // Head shake on error: three 1-pixel steps each way, stepped like a sprite.
  useEffect(() => {
    if (!reactKey || prefersReducedMotion()) return
    shakeTarget.current?.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-1px)" },
        { transform: "translateX(1px)" },
        { transform: "translateX(-1px)" },
        { transform: "translateX(1px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 360, easing: "steps(1, end)" },
    )
  }, [reactKey])

  const centerLeft = EYES.left.x + (EYES.width - EYES.pupilWidth) / 2
  const centerRight = EYES.right.x + (EYES.width - EYES.pupilWidth) / 2

  return (
    <svg
      ref={svgRef}
      className={className}
      viewBox={`0 0 ${GRID} ${GRID}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <g ref={shakeTarget}>
        {SPRITE_RUNS.map((run) => (
          <rect
            key={`${run.x}-${run.y}`}
            x={run.x}
            y={run.y}
            width={run.w}
            height="1"
            fill={run.fill}
          />
        ))}

        {[EYES.left, EYES.right].map((eye) => (
          <rect
            key={eye.x}
            x={eye.x}
            y={EYES.top}
            width={EYES.width}
            height={EYES.height}
            fill={EYES.sclera}
          />
        ))}

        <rect
          ref={leftPupil}
          x={centerLeft}
          y={EYES.top}
          width={EYES.pupilWidth}
          height={EYES.height}
          fill={EYES.pupil}
        />
        <rect
          ref={rightPupil}
          x={centerRight}
          y={EYES.top}
          width={EYES.pupilWidth}
          height={EYES.height}
          fill={EYES.pupil}
        />

        {/* Eyelids: skin over the eyes with a dark lash line, hidden until a blink. */}
        <g ref={lids} style={{ visibility: "hidden" }} fill={EYES.lids}>
          {[EYES.left, EYES.right].map((eye) => (
            <g key={eye.x}>
              <rect x={eye.x} y={EYES.top} width={EYES.width} height={EYES.height} />
              <rect
                x={eye.x}
                y={EYES.top + 1}
                width={EYES.width}
                height="1"
                fill="#17131d"
              />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}
