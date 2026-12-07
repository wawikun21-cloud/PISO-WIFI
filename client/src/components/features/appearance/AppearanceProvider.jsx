import { useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { useTheme } from "@/components/theme-provider.jsx"
import { AppearanceContext } from "./appearanceContext.js"
import { fetchAppearance } from "./appearanceApi.js"
import { buildAccentVariables } from "./colorUtils.js"
import { DEFAULT_APPEARANCE, getPageKey } from "./appearanceDefaults.js"

// Loads the administrator's branding, background and theme once, then applies
// the parts that live on the whole document: accent color, starting
// light/dark mode, browser tab title and icon. If loading fails, the pages
// quietly keep the built-in look.
export function AppearanceProvider({ children }) {
  const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE)
  const [loaded, setLoaded] = useState(false)
  const { pathname } = useLocation()
  const { applyDefaultTheme } = useTheme()

  const pageKey = getPageKey(pathname)
  const page = appearance.pages[pageKey]
  const { siteName, logo } = appearance.branding

  useEffect(() => {
    let active = true
    fetchAppearance()
      .then((data) => {
        if (active) {
          setAppearance(data)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setLoaded(true)
        }
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    applyDefaultTheme(page.themeMode)
  }, [applyDefaultTheme, page.themeMode])

  useEffect(() => {
    const variables = buildAccentVariables(page.accentColor)
    const root = document.documentElement
    for (const [name, value] of Object.entries(variables)) {
      root.style.setProperty(name, value)
    }
    return () => {
      for (const name of Object.keys(variables)) {
        root.style.removeProperty(name)
      }
    }
  }, [page.accentColor])

  useEffect(() => {
    if (!siteName) {
      return undefined
    }
    const previousTitle = document.title
    document.title = siteName
    return () => {
      document.title = previousTitle
    }
  }, [siteName])

  const logoUrl = logo?.url
  useEffect(() => {
    const icon = document.querySelector('link[rel~="icon"]')
    if (!logoUrl || !icon) {
      return undefined
    }
    const previous = { href: icon.href, type: icon.type }
    icon.href = logoUrl
    icon.removeAttribute("type")
    return () => {
      icon.href = previous.href
      icon.type = previous.type
    }
  }, [logoUrl])

  const value = useMemo(
    () => ({
      appearance,
      branding: appearance.branding,
      page,
      pageKey,
      loaded,
      setAppearance,
    }),
    [appearance, page, pageKey, loaded]
  )

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  )
}
