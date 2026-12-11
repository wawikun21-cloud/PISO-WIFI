import { useState } from "react"
import { cn } from "@/lib/utils.js"
import { useNavigation } from "./NavigationContext.jsx"
import { Sidebar } from "./Sidebar.jsx"
import { MobileHeader } from "./MobileHeader.jsx"
import { MobileNavDrawer } from "./MobileNavDrawer.jsx"
import { MobileTabBar } from "./MobileTabBar.jsx"
import { PageBackground } from "@/components/features/appearance/PageBackground.jsx"

export function AppShell({ children, showTopbar = true }) {
  const { isMobile, isSidebarCollapsed } = useNavigation()
  const hasSidebar = showTopbar
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="relative isolate min-h-svh bg-background text-foreground">
      <PageBackground />

      {/* Mobile Header */}
      {isMobile && showTopbar && (
        <>
          <MobileHeader onMenuClick={() => setDrawerOpen(true)} />
          <MobileNavDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
        </>
      )}

      {/* Desktop Sidebar */}
      {!isMobile && hasSidebar && <Sidebar />}

      {/* Main Content Area */}
      <main
        className={cn(
          "transition-all duration-200",
          !isMobile && hasSidebar
            ? isSidebarCollapsed
              ? "lg:ml-18"
              : "lg:ml-72"
            : "",
          showTopbar ? "pt-16 lg:pt-0" : "pt-0"
        )}
      >
        {isMobile && showTopbar && (
          <div className="h-16 lg:hidden" aria-hidden="true" />
        )}
        <div
          className={cn(
            "mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8",
            !isMobile && hasSidebar && "pb-8"
          )}
        >
          {/* Content wrapper for background readability */}
          <div className="min-h-[calc(100vh-4rem)]">{children}</div>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <MobileTabBar />
    </div>
  )
}
