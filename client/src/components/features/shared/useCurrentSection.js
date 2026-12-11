import { useLocation } from "react-router-dom"
import { SECTIONS } from "./navigationConfig.js"

// The highlighted menu item always follows the address bar, so it can never
// disagree with the page that is open.
export function useCurrentSection() {
  const { pathname } = useLocation()
  if (pathname.startsWith("/admin/appearance")) return SECTIONS.SETTINGS
  if (pathname.startsWith("/admin")) return SECTIONS.INBOX
  if (pathname === "/" || pathname.startsWith("/customer")) return SECTIONS.HOME
  return null
}
