import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils.js"
import { getPageKey } from "./appearanceDefaults.js"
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
  const { pathname } = useLocation()
  const videoRef = useRef(null)
  // Sound is on by default on the visitor page. `muted` is the visitor's own
  // choice; `blocked` means the browser refused sound before any tap (most do),
  // so the video plays silently until the first touch, click or key press.
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)

  // A preview shows exactly what the admin chose, so visitor preferences only
  // apply on the real page.
  const respectPreferences = !contained
  const useDesktop = viewport === "auto" ? isWideScreen : viewport === "desktop"
  const media = useDesktop
    ? (current.backgroundDesktop ?? current.backgroundMobile)
    : (current.backgroundMobile ?? current.backgroundDesktop)

  const mediaUrl = media?.url
  const isVideo = media?.kind === "video"
  const keepStill = respectPreferences && reducedMotion
  // Only the visitor-facing page plays sound; the admin screens and the
  // appearance preview stay silent.
  const soundAllowed =
    isVideo && !keepStill && !contained && getPageKey(pathname) === "customer"
  const wantSound = soundAllowed && !muted
  const audible = wantSound && !blocked

  // Tries to turn sound on. Allowed only after the visitor has interacted.
  const unlockSound = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = false
    video
      .play()
      .then(() => setBlocked(false))
      .catch(() => {
        video.muted = true
      })
  }, [])

  // Start with sound; if the browser refuses, fall back to a silent autoplay.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !wantSound
    video.play()?.catch(() => {
      if (!wantSound) return
      video.muted = true
      setBlocked(true)
      video.play().catch(() => {})
    })
  }, [wantSound, mediaUrl])

  // While blocked, the first interaction anywhere on the page turns sound on.
  useEffect(() => {
    if (!blocked) return
    const events = ["pointerdown", "keydown", "touchend"]
    const handler = (event) => {
      // The sound button handles its own tap.
      if (
        event.target instanceof Element &&
        event.target.closest("[data-sound-toggle]")
      ) {
        return
      }
      unlockSound()
    }
    events.forEach((name) => window.addEventListener(name, handler))
    return () =>
      events.forEach((name) => window.removeEventListener(name, handler))
  }, [blocked, unlockSound])

  const toggleSound = () => {
    if (blocked) {
      unlockSound()
    } else {
      setMuted((value) => !value)
    }
  }

  if (!media) {
    return null
  }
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

  return (
    <>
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
            ref={videoRef}
            className="size-full object-cover"
            style={mediaStyle}
            src={media.url}
            autoPlay={!keepStill}
            loop
            muted={!audible}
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
      {soundAllowed ? (
        <button
          type="button"
          data-sound-toggle
          onClick={toggleSound}
          aria-pressed={audible}
          aria-label={
            audible ? "Turn background sound off" : "Turn background sound on"
          }
          className="fixed top-4 right-4 z-30 flex size-11 items-center justify-center rounded-full border border-border bg-background/80 text-foreground shadow-md backdrop-blur outline-none hover:bg-background focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {audible ? (
            <Volume2 className="size-5" aria-hidden="true" />
          ) : (
            <VolumeX className="size-5" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </>
  )
}
