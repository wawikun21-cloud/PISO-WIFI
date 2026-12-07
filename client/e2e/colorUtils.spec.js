import { test, expect } from "@playwright/test"
import {
  ACCENT_PRESETS,
  buildAccentVariables,
  getContrastRatio,
  getReadableForeground,
  isHexColor,
} from "../src/components/features/appearance/colorUtils.js"

test.describe("accent colors", () => {
  test("recognizes only six-digit hex colors", () => {
    for (const value of ["#000000", "#FFFFFF", "#0f766e"]) {
      expect(isHexColor(value)).toBe(true)
    }
    for (const value of [
      "000000",
      "#fff",
      "#12345g",
      "#0f766e;",
      "",
      null,
      5,
    ]) {
      expect(isHexColor(value)).toBe(false)
    }
  })

  test("measures contrast between black and white as 21", () => {
    expect(getContrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1)
    expect(getContrastRatio("#336699", "#336699")).toBeCloseTo(1, 5)
  })

  test("picks white text on dark colors and black text on light colors", () => {
    expect(getReadableForeground("#1e1b4b")).toBe("#ffffff")
    expect(getReadableForeground("#fde047")).toBe("#000000")
  })

  test("every color gets readable button text, even awkward mid-tones", () => {
    const awkward = ["#808080", "#777777", "#0088cc", "#ff0000", "#00ff00"]
    for (const color of [...awkward, ...ACCENT_PRESETS.map((p) => p.value)]) {
      const text = getReadableForeground(color)
      expect(getContrastRatio(color, text)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test("builds the CSS variables, or nothing for a bad color", () => {
    expect(buildAccentVariables("#4338ca")).toEqual({
      "--primary": "#4338ca",
      "--primary-foreground": "#ffffff",
      "--ring": "#4338ca",
    })
    expect(buildAccentVariables(null)).toEqual({})
    expect(buildAccentVariables("red")).toEqual({})
  })
})
