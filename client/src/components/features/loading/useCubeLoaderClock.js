import { useEffect, useState, useSyncExternalStore } from "react"
import { STILL_FRAME_SECONDS } from "./cubeLoaderTimeline.js"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeToReducedMotion(onChange) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY)
  mediaQuery.addEventListener("change", onChange)
  return () => mediaQuery.removeEventListener("change", onChange)
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

// Returns how many seconds the animation has been running. People who asked
// the system for reduced motion get one fixed time, so nothing moves.
export function useCubeLoaderClock() {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => false
  )
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined
    }

    const startedAt = performance.now()
    let frameId = requestAnimationFrame(function tick(now) {
      setElapsedSeconds((now - startedAt) / 1000)
      frameId = requestAnimationFrame(tick)
    })

    // Stop the loop when the loader unmounts so it never leaks.
    return () => cancelAnimationFrame(frameId)
  }, [prefersReducedMotion])

  return prefersReducedMotion ? STILL_FRAME_SECONDS : elapsedSeconds
}
