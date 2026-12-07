import { cn } from "@/lib/utils.js"
import { useAppearance } from "./useAppearance.js"
import {
  useMediaQuery,
  usePrefersReducedMotion,
  useSaveData,
} from "./useMediaPreferences.js"

// Picture or looping video behind a page, with an adjustable overlay so text
// stays readable.
//
// - Shows the desktop file on wide screens and the mobile file on small ones,
//   falling back to whichever one exists.
// - Visitors who prefer reduced motion get no animated GIF and a paused video.
// - Visitors with data-saver on get no video, which keeps the hotspot light.
//
// `settings` and `viewport` let the admin preview draw a draft inside a small
// frame (`contained`) instead of the whole page.
export function PageBackground({
  settings,
  viewport = "auto",
  contained = false,
}) {
  const { page } = useAppearance()
  const current = settings ?? page
  const isWideScreen = useMediaQuery("(min-width: 768px)")
  const reducedMotion = usePrefersReducedMotion()
  const saveData = useSaveData()

  // A preview shows exactly what the admin chose, so visitor preferences only
  // apply on the real page.
  const respectPreferences = !contained
  const useDesktop = viewport === "auto" ? isWideScreen : viewport === "desktop"
  const media = useDesktop
    ? (current.backgroundDesktop ?? current.backgroundMobile)
    : (current.backgroundMobile ?? current.backgroundDesktop)

  if (!media) {
    return null
  }
  const isVideo = media.kind === "video"
  const isAnimated = isVideo || media.mimeType === "image/gif"
  if (respectPreferences && isVideo && saveData) {
    return null
  }
  if (respectPreferences && media.mimeType === "image/gif" && reducedMotion) {
    return null
  }

  const blur = current.overlayBlur
  const mediaStyle =
    blur > 0
      ? // Scaling up hides the soft edges the blur creates.
        { filter: `blur(${blur}px)`, transform: "scale(1.08)" }
      : undefined
  const keepStill = respectPreferences && reducedMotion

  return (
    <div
      aria-hidden="true"
      data-testid="page-background"
      data-animated={isAnimated}
      className={cn(
        "inset-0 overflow-hidden",
        contained ? "absolute" : "pointer-events-none fixed -z-10"
      )}
    >
      {isVideo ? (
        <video
          key={media.url}
          ref={(element) => {
            // React does not always set the muted attribute that autoplay needs.
            if (element) {
              element.muted = true
            }
          }}
          className="size-full object-cover"
          style={mediaStyle}
          src={media.url}
          autoPlay={!keepStill}
          loop
          muted
          playsInline
          preload={keepStill ? "metadata" : "auto"}
        />
      ) : (
        <img
          key={media.url}
          className="size-full object-cover"
          style={mediaStyle}
          src={media.url}
          alt=""
          draggable={false}
        />
      )}
      <div
        className="absolute inset-0 bg-background"
        style={{ opacity: current.overlayOpacity / 100 }}
      />
    </div>
  )
}
