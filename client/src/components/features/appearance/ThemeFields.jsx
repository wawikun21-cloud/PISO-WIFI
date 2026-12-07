import { useState } from "react"
import { cn } from "@/lib/utils.js"
import {
  ACCENT_PRESETS,
  getContrastRatio,
  getReadableForeground,
  isHexColor,
} from "./colorUtils.js"
import { SegmentedControl } from "./SegmentedControl.jsx"

const MODE_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match device" },
]

const DEFAULT_PICKER_COLOR = "#047857"

export function ThemeFields({ pageKey, draft, onChange }) {
  const [hexText, setHexText] = useState(draft.accentColor ?? "")

  const setAccent = (value) => {
    setHexText(value ?? "")
    onChange({ accentColor: value })
  }

  const handleHexChange = (event) => {
    const text = event.target.value.trim()
    setHexText(text)
    if (isHexColor(text)) {
      onChange({ accentColor: text.toLowerCase() })
    }
  }

  const hexLooksWrong = hexText !== "" && !isHexColor(hexText)
  const accent = draft.accentColor
  const foreground = accent ? getReadableForeground(accent) : null

  return (
    <section
      className="space-y-6 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
      aria-labelledby="theme-heading"
    >
      <div>
        <h2 className="text-xl font-semibold" id="theme-heading">
          Theme
        </h2>
        <p className="text-sm text-muted-foreground">
          Visitors can still switch between light and dark themselves. Your
          choice here is only where they start.
        </p>
      </div>

      <SegmentedControl
        legend="Starting mode"
        name={`${pageKey}-theme-mode`}
        value={draft.themeMode}
        onChange={(themeMode) => onChange({ themeMode })}
        options={MODE_OPTIONS}
      />

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Accent color</legend>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={cn(
              "flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm",
              accent === null
                ? "border-foreground font-medium"
                : "border-border text-muted-foreground"
            )}
            aria-pressed={accent === null}
            onClick={() => setAccent(null)}
          >
            Default
          </button>
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm",
                accent === preset.value
                  ? "border-foreground font-medium"
                  : "border-border text-muted-foreground"
              )}
              aria-pressed={accent === preset.value}
              onClick={() => setAccent(preset.value)}
            >
              <span
                className="size-4 rounded-full border border-border"
                style={{ backgroundColor: preset.value }}
                aria-hidden="true"
              />
              {preset.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm" htmlFor={`${pageKey}-accent-picker`}>
            Custom color
          </label>
          <input
            id={`${pageKey}-accent-picker`}
            className="h-10 w-14 cursor-pointer rounded-lg border border-input bg-background p-1"
            type="color"
            value={accent ?? DEFAULT_PICKER_COLOR}
            onChange={(event) => setAccent(event.target.value.toLowerCase())}
          />
          <label className="sr-only" htmlFor={`${pageKey}-accent-hex`}>
            Custom color as hex code
          </label>
          <input
            id={`${pageKey}-accent-hex`}
            className="h-10 w-28 rounded-lg border border-input bg-background px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
            value={hexText}
            onChange={handleHexChange}
            placeholder="#047857"
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={hexLooksWrong}
          />
        </div>
        {hexLooksWrong ? (
          <p className="text-sm text-destructive" role="alert">
            Use a hex color such as #047857.
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">
          {accent
            ? `Button text is set to ${foreground === "#ffffff" ? "white" : "black"} automatically (contrast ${getContrastRatio(accent, foreground).toFixed(1)}:1) so it stays readable.`
            : "Uses the built-in green."}
        </p>
      </fieldset>

      <div className="space-y-4">
        <RangeField
          id={`${pageKey}-overlay`}
          label="Overlay strength"
          hint="Covers the background with the page color so text is easier to read."
          unit="%"
          min={0}
          max={90}
          step={5}
          value={draft.overlayOpacity}
          onChange={(overlayOpacity) => onChange({ overlayOpacity })}
        />
        <RangeField
          id={`${pageKey}-blur`}
          label="Background blur"
          hint="Softens the picture or video behind the content."
          unit=" px"
          min={0}
          max={24}
          step={1}
          value={draft.overlayBlur}
          onChange={(overlayBlur) => onChange({ overlayBlur })}
        />
      </div>
    </section>
  )
}

function RangeField({
  id,
  label,
  hint,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-medium" htmlFor={id}>
          {label}
        </label>
        <output className="text-sm text-muted-foreground" htmlFor={id}>
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        className="h-8 w-full cursor-pointer accent-primary"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-describedby={`${id}-hint`}
      />
      <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
        {hint}
      </p>
    </div>
  )
}
