import { cn } from "@/lib/utils.js"
import { buildFaces, projectFaces } from "./cubeLoaderGeometry.js"
import { getCameraAngle, getShapePose } from "./cubeLoaderTimeline.js"
import { useCubeLoaderClock } from "./useCubeLoaderClock.js"

const CAMERA_ELEVATION = (28 * Math.PI) / 180

// Colors come from the theme tokens so the loader follows light/dark mode.
// "onPrimary" is for use inside a primary-colored button.
const TONES = {
  default: {
    face: "fill-background stroke-background",
    line: "stroke-foreground",
  },
  onPrimary: {
    face: "fill-primary stroke-primary",
    line: "stroke-primary-foreground",
  },
}

// Decorative animated loader. It is hidden from assistive technology; the
// parent is responsible for announcing "loading" (see LoadingScreen).
export function CubeLoader({ tone = "default", strokeWidth = 0.1, className }) {
  const elapsedSeconds = useCubeLoaderClock()
  const pose = getShapePose(elapsedSeconds)
  const drawnFaces = projectFaces(buildFaces(pose), {
    angle: getCameraAngle(elapsedSeconds),
    elevation: CAMERA_ELEVATION,
    scale: pose.scale,
  })
  const colors = TONES[tone] ?? TONES.default

  return (
    <svg
      className={cn("size-32", className)}
      viewBox="-2.6 -2.6 5.2 5.2"
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawnFaces.map((face, index) => (
        <g key={index}>
          {/* The thin same-color stroke hides hairline gaps between faces. */}
          <path className={colors.face} strokeWidth={0.04} d={face.fillPath} />
          <path
            className={colors.line}
            strokeWidth={strokeWidth}
            d={face.edgePath}
          />
        </g>
      ))}
    </svg>
  )
}
