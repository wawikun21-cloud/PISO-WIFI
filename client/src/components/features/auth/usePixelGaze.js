import { useEffect } from "react"
import { EYES, GRID } from "./pixelSprite.js"

// Distance (px) at which the pupils reach full deflection. Closer than this
// they ease toward the centre, so a cursor parked on his nose looks forward.
const FULL_DEFLECTION_PX = 140
// Vertical dead zone: between these the pupil is the tall "looking straight" shape.
const VERTICAL_THRESHOLD = 0.33

const EYE_CENTER_Y = EYES.top + EYES.height / 2

export function pupilFor(eyeLeft, svgRect, target) {
  const unit = svgRect.width / GRID
  const eyeX = svgRect.left + (eyeLeft + EYES.width / 2) * unit
  const eyeY = svgRect.top + EYE_CENTER_Y * unit

  const dx = target.x - eyeX
  const dy = target.y - eyeY
  const dist = Math.hypot(dx, dy)
  const strength = Math.min(1, dist / FULL_DEFLECTION_PX)
  const tx = dist ? (dx / dist) * strength : 0
  const ty = dist ? (dy / dist) * strength : 0

  // Pupils live on whole pixels: that is what keeps the eyes looking like
  // pixel art instead of a smooth vector dot.
  const travel = (EYES.width - EYES.pupilWidth) / 2
  const x = Math.round(eyeLeft + EYES.width / 2 - EYES.pupilWidth / 2 + travel * tx)

  if (ty < -VERTICAL_THRESHOLD) return { x, y: EYES.top, h: 2 }
  if (ty > VERTICAL_THRESHOLD) return { x, y: EYES.top + 1, h: 2 }
  return { x, y: EYES.top, h: EYES.height }
}

// Points the pupils at the pointer. A focused form control also pulls his
// gaze (last event wins), which keeps it working on touch screens where there
// is no hovering cursor.
//
// Everything is written straight to the SVG nodes: pointer moves never cause
// a React render.
export function usePixelGaze(svgRef, leftPupilRef, rightPupilRef) {
  useEffect(() => {
    const svg = svgRef.current
    const left = leftPupilRef.current
    const right = rightPupilRef.current
    if (!svg || !left || !right) return undefined

    let target = null
    let frame = 0

    const paint = () => {
      frame = 0
      if (!target) return
      const rect = svg.getBoundingClientRect()
      if (!rect.width) return
      for (const [node, eye] of [
        [left, EYES.left],
        [right, EYES.right],
      ]) {
        const p = pupilFor(eye.x, rect, target)
        node.setAttribute("x", p.x)
        node.setAttribute("y", p.y)
        node.setAttribute("height", p.h)
      }
    }

    const aimAt = (x, y) => {
      target = { x, y }
      if (!frame) frame = requestAnimationFrame(paint)
    }

    const onPointer = (event) => aimAt(event.clientX, event.clientY)
    const onFocus = (event) => {
      const box = event.target.getBoundingClientRect?.()
      if (box) aimAt(box.left + box.width / 2, box.top + box.height / 2)
    }
    const onResize = () => {
      if (!frame) frame = requestAnimationFrame(paint)
    }

    window.addEventListener("pointermove", onPointer, { passive: true })
    window.addEventListener("pointerdown", onPointer, { passive: true })
    window.addEventListener("focusin", onFocus)
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("pointermove", onPointer)
      window.removeEventListener("pointerdown", onPointer)
      window.removeEventListener("focusin", onFocus)
      window.removeEventListener("resize", onResize)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [svgRef, leftPupilRef, rightPupilRef])
}
