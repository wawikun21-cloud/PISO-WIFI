// Shared helpers for the coupon cards: duration as DD:HH:MM:SS, dates, status.

export const MIN_DURATION_SECONDS = 60
export const MAX_DURATION_SECONDS = 30 * 86400

const DAY = 86400
const HOUR = 3600
const MINUTE = 60

export function secondsToParts(totalSeconds) {
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  return {
    days: Math.floor(total / DAY),
    hours: Math.floor((total % DAY) / HOUR),
    minutes: Math.floor((total % HOUR) / MINUTE),
    seconds: total % MINUTE,
  }
}

export function partsToSeconds({ days, hours, minutes, seconds }) {
  return days * DAY + hours * HOUR + minutes * MINUTE + seconds
}

const pad = (number) => String(number).padStart(2, "0")

// 90061 -> "01:01:01:01"
export function formatDuration(totalSeconds) {
  const { days, hours, minutes, seconds } = secondsToParts(totalSeconds)
  return [days, hours, minutes, seconds].map(pad).join(":")
}

export function durationError(totalSeconds) {
  if (totalSeconds < MIN_DURATION_SECONDS) {
    return `Duration must be at least ${formatDuration(MIN_DURATION_SECONDS)} (DD:HH:MM:SS).`
  }
  if (totalSeconds > MAX_DURATION_SECONDS) {
    return `Duration cannot be more than ${formatDuration(MAX_DURATION_SECONDS)} (DD:HH:MM:SS).`
  }
  return ""
}

// <input type="datetime-local"> works in local time without a zone.
export function isoToLocalInput(iso) {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const offsetMs = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

export function localInputToIso(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function formatDateTime(iso) {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

// A coupon stays "unused" in the database until someone tries it after its
// redeem-by date, so the card works that out itself.
export function effectiveStatus(coupon) {
  if (
    coupon.status === "unused" &&
    coupon.redeemBy &&
    new Date(coupon.redeemBy).getTime() <= Date.now()
  ) {
    return "expired"
  }
  return coupon.status
}

export const STATUS_STYLES = {
  unused: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  redeemed: "bg-muted text-muted-foreground",
  expired: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  revoked: "bg-destructive/10 text-destructive",
}

export function buildCouponUrl(code) {
  return `${window.location.origin}/?code=${encodeURIComponent(code)}`
}
