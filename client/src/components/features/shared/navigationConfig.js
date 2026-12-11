import {
  Home,
  LayoutDashboard,
  Palette,
  User,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

export const SECTIONS = {
  HOME: "home",
  INBOX: "inbox",
  SETTINGS: "settings",
  USER: "user",
}

export const navigationSections = [
  {
    id: SECTIONS.HOME,
    label: "Home",
    icon: Home,
    href: "/customer",
    roles: ["admin", "customer"],
    group: "primary",
    order: 1,
  },
  {
    id: SECTIONS.INBOX,
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin",
    roles: ["admin"],
    group: "primary",
    order: 2,
    badge: null, // Will be set dynamically from API
  },
  {
    id: SECTIONS.SETTINGS,
    label: "Appearance",
    icon: Palette,
    href: "/admin/appearance",
    roles: ["admin"],
    group: "secondary",
    order: 3,
  },
  {
    id: SECTIONS.USER,
    label: "Account",
    icon: User,
    href: "#", // Handled by dropdown menu
    roles: ["admin", "customer"],
    group: "user",
    order: 4,
  },
]

// Sections shown as tabs on mobile bottom bar
export const mobileTabSections = [SECTIONS.HOME, SECTIONS.INBOX]

// Sections shown in "More" sheet on mobile
export const mobileMoreSections = [SECTIONS.SETTINGS]

// User menu items - only valid routes
export const userMenuItems = [
  { label: "Logout", href: "/logout", icon: LogOut, variant: "destructive" },
]

// Icons for collapsed sidebar tooltips
export const sidebarIcons = {
  [SECTIONS.HOME]: Home,
  [SECTIONS.INBOX]: LayoutDashboard,
  [SECTIONS.SETTINGS]: Palette,
  [SECTIONS.USER]: User,
  collapse: ChevronLeft,
  expand: ChevronRight,
  menu: Menu,
}
