import { useId } from "react"
import {
  MAX_DURATION_SECONDS,
  formatDuration,
  partsToSeconds,
  secondsToParts,
} from "./couponFormat.js"

const FIELDS = [
  { key: "days", label: "DD", name: "Days", max: 30 },
  { key: "hours", label: "HH", name: "Hours", max: 23 },
  { key: "minutes", label: "MM", name: "Minutes", max: 59 },
  { key: "seconds", label: "SS", name: "Seconds", max: 59 },
]

const PRESETS = [
  { label: "30 min", seconds: 1800 },
  { label: "1 hour", seconds: 3600 },
  { label: "3 hours", seconds: 10800 },
  { label: "1 day", seconds: 86400 },
]

// Duration picker that reads and writes whole seconds but is typed as
// DD:HH:MM:SS. Each part is limited to its own range, so 90 minutes cannot be
// typed in by accident; use 01:30 instead.
export function DurationInput({ label, value, onChange, error, disabled }) {
  const groupId = useId()
  const parts = secondsToParts(value)

  const update = (key, nextValue) => {
    const next = { ...parts, [key]: nextValue }
    onChange(Math.min(partsToSeconds(next), MAX_DURATION_SECONDS))
  }

  const handleChange = (field, event) => {
    const digits = event.target.value.replace(/\D/g, "").slice(-2)
    update(field.key, Math.min(Number(digits || 0), field.max))
  }

  const handleKeyDown = (field, event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
    event.preventDefault()
    const step = event.key === "ArrowUp" ? 1 : -1
    const wrapped = parts[field.key] + step
    update(field.key, Math.min(Math.max(wrapped, 0), field.max))
  }

  return (
    <fieldset
      className="min-w-0"
      aria-describedby={`${groupId}-hint`}
      disabled={disabled}
    >
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex items-start gap-1.5">
        {FIELDS.map((field, index) => (
          <div key={field.key} className="flex items-start gap-1.5">
            {index > 0 ? (
              <span
                aria-hidden="true"
                className="pt-2 font-mono text-lg text-muted-foreground"
              >
                :
              </span>
            ) : null}
            <label className="block text-center">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={pad(parts[field.key])}
                onChange={(event) => handleChange(field, event)}
                onKeyDown={(event) => handleKeyDown(field, event)}
                onFocus={(event) => event.target.select()}
                aria-label={field.name}
                aria-invalid={error ? "true" : undefined}
                className="h-10 w-12 rounded-md border border-input bg-background text-center font-mono text-base aria-invalid:border-destructive"
              />
              <span className="mt-1 block text-[10px] font-medium tracking-wide text-muted-foreground">
                {field.label}
              </span>
            </label>
          </div>
        ))}
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(preset.seconds)}
            aria-pressed={value === preset.seconds}
            className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground hover:bg-muted aria-pressed:border-primary aria-pressed:text-primary"
          >
            {preset.label}
          </button>
        ))}
      </div>
      <p
        id={`${groupId}-hint`}
        className={`mt-2 text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}
        role={error ? "alert" : undefined}
      >
        {error ||
          `${formatDuration(value)} — days : hours : minutes : seconds (max 30 days)`}
      </p>
    </fieldset>
  )
}

function pad(number) {
  return String(number).padStart(2, "0")
}
