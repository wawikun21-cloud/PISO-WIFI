import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react"
import {
  navigationSections,
  mobileTabSections,
  mobileMoreSections,
} from "./navigationConfig.js"

const NavigationContext = createContext(null)

export function NavigationProvider({ children }) {
  const [activeSection, setActiveSection] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("activeSection")
      if (saved && navigationSections.find((s) => s.id === saved)) {
        return saved
      }
    }
    return "home"
  })
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("isSidebarCollapsed")
      return saved === "true"
    }
    return false
  })
  const [isMobile, setIsMobile] = useState(false)

  // Sync activeSection to localStorage
  useEffect(() => {
    localStorage.setItem("activeSection", activeSection)
  }, [activeSection])

  // Sync sidebar collapse state to localStorage
  useEffect(() => {
    localStorage.setItem("isSidebarCollapsed", String(isSidebarCollapsed))
  }, [isSidebarCollapsed])

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024) // lg breakpoint
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const toggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev)
  }, [])

  const handleSectionChange = useCallback(
    (sectionId) => {
      const section = navigationSections.find((s) => s.id === sectionId)
      if (section) {
        setActiveSection(sectionId)
        // On mobile, close the sheet/drawer after selection
        if (isMobile) {
          // The MobileTabBar/MoreMenu will handle closing themselves
        }
      }
    },
    [isMobile]
  )

  const value = useMemo(
    () => ({
      activeSection,
      setActiveSection: handleSectionChange,
      isSidebarCollapsed,
      setIsSidebarCollapsed,
      toggleSidebar,
      isMobile,
      navigationSections,
      mobileTabSections,
      mobileMoreSections,
    }),
    [
      activeSection,
      isSidebarCollapsed,
      isMobile,
      handleSectionChange,
      toggleSidebar,
    ]
  )

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  )
}

export function useNavigation() {
  const context = useContext(NavigationContext)
  if (!context) {
    throw new Error("useNavigation must be used within a NavigationProvider")
  }
  return context
}
