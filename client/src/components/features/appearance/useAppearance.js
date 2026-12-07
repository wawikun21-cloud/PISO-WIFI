import { useContext } from "react"
import { AppearanceContext } from "./appearanceContext.js"

export function useAppearance() {
  return useContext(AppearanceContext)
}
