import { createContext } from "react"
import { DEFAULT_APPEARANCE } from "./appearanceDefaults.js"

// Without a provider the pages simply use the built-in look.
export const AppearanceContext = createContext({
  appearance: DEFAULT_APPEARANCE,
  branding: DEFAULT_APPEARANCE.branding,
  page: DEFAULT_APPEARANCE.pages.customer,
  pageKey: "customer",
  loaded: true,
  setAppearance: () => {},
})
