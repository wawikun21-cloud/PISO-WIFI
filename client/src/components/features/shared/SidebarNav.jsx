import { Link } from "react-router-dom"
import { cn } from "@/lib/utils.js"
import { useNavigation } from "./NavigationContext.jsx"
import { useCurrentSection } from "./useCurrentSection.js"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const GROUPS = [
  { id: "primary", label: "Menu" },
  { id: "secondary", label: "Settings" },
]

function NavItem({ section, active, collapsed, onNavigate }) {
  const Icon = section.icon
  const link = (
    <Link
      to={section.href}
      onClick={() => {
        onNavigate?.(section.id)
      }}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? section.label : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        collapsed && "justify-center px-0"
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {collapsed ? null : <span className="truncate">{section.label}</span>}
    </Link>
  )

  if (!collapsed) return link

  // A collapsed sidebar only shows icons, so the name appears on hover/focus.
  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right">{section.label}</TooltipContent>
    </Tooltip>
  )
}

// The grouped menu, shared by the desktop sidebar and the mobile drawer.
export function SidebarNav({ collapsed = false, onNavigate }) {
  const { navigationSections, setActiveSection } = useNavigation()
  const current = useCurrentSection()

  const handleNavigate = (id) => {
    setActiveSection(id)
    onNavigate?.()
  }

  return (
    <div className="flex flex-col gap-5 px-3 py-4">
      {GROUPS.map((group) => {
        const sections = navigationSections.filter(
          (section) => section.group === group.id
        )
        if (sections.length === 0) return null
        return (
          <nav key={group.id} aria-label={group.label}>
            {collapsed ? (
              <div className="mx-3 mb-2 h-px bg-border" aria-hidden="true" />
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <NavItem
                    section={section}
                    active={current === section.id}
                    collapsed={collapsed}
                    onNavigate={handleNavigate}
                  />
                </li>
              ))}
            </ul>
          </nav>
        )
      })}
    </div>
  )
}
