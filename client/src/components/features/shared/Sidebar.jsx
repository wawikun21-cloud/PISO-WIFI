import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { cn } from "@/lib/utils.js"
import { useNavigation } from "./NavigationContext.jsx"
import { AccountMenu } from "./AccountMenu.jsx"
import { BrandMark } from "./BrandMark.jsx"
import { SidebarNav } from "./SidebarNav.jsx"
import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Sidebar() {
  const { isSidebarCollapsed, toggleSidebar } = useNavigation()
  const collapsed = isSidebarCollapsed
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-40 flex h-svh flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out",
        collapsed ? "w-18" : "w-72"
      )}
      aria-label="Main navigation"
    >
      <TooltipProvider delay={150}>
        <div
          className={cn(
            "flex shrink-0 border-b border-border p-3",
            collapsed
              ? "flex-col items-center gap-2"
              : "h-16 items-center justify-between gap-2"
          )}
        >
          <BrandMark showName={!collapsed} />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="shrink-0 text-muted-foreground"
          >
            <ToggleIcon />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <SidebarNav collapsed={collapsed} />
        </div>

        <div className="shrink-0 border-t border-border p-3">
          <AccountMenu collapsed={collapsed} />
        </div>
      </TooltipProvider>
    </aside>
  )
}
