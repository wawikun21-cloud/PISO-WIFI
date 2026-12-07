// Color helpers for the accent color. Everything here is pure, so it is easy
// to test on its own.

// Ready-made accent colors. Any of them is safe: the text color on top is
// always picked automatically so it stays readable.
export const ACCENT_PRESETS = [
  { name: "Emerald", value: "#047857" },
  { name: "Ocean", value: "#0369a1" },
  { name: "Indigo", value: "#4338ca" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Rose", value: "#be123c" },
  { name: "Orange", value: "#c2410c" },
  { name: "Amber", value: "#b45309" },
  { name: "Slate", value: "#334155" },
]

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

export function isHexColor(value) {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value)
}

function toLinearChannel(channel) {
  const unit = channel / 255
  return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
}

// Relative luminance as defined by WCAG 2.
export function getLuminance(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    toLinearChannel(parseInt(hex.slice(start, start + 2), 16))
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// WCAG contrast ratio between two colors, from 1 (same) to 21 (black/white).
export function getContrastRatio(firstHex, secondHex) {
  const first = getLuminance(firstHex)
  const second = getLuminance(secondHex)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

// Black or white, whichever is easier to read on the given color. The best of
// the two always reaches a contrast of at least 4.5, the WCAG AA level for
// normal text, so any accent color gives a readable button.
export function getReadableForeground(hex) {
  return getContrastRatio(hex, "#ffffff") >= getContrastRatio(hex, "#000000")
    ? "#ffffff"
    : "#000000"
}

// The CSS variables that recolor buttons and focus rings.
export function buildAccentVariables(hex) {
  if (!isHexColor(hex)) {
    return {}
  }
  return {
    "--primary": hex,
    "--primary-foreground": getReadableForeground(hex),
    "--ring": hex,
  }
}
