import { cn } from "@/lib/utils.js"
import { useCurrentSection } from "./useCurrentSection.js"
import { useNavigation } from "./NavigationContext.jsx"
import { userMenuItems } from "./navigationConfig.js"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { DEFAULT_ADMIN_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { useTheme } from "@/components/theme-provider.jsx"
import { Menu, Sun, Moon, ChevronDown } from "lucide-react"

export function MobileHeader({ onMenuClick }) {
  const { navigationSections, isMobile } = useNavigation()
  const activeSection = useCurrentSection()
  const { branding } = useAppearance()
  const { theme, setTheme } = useTheme()

  const currentSection = navigationSections.find((s) => s.id === activeSection)
  const sectionLabel = currentSection?.label ?? "Dashboard"
  const userName = branding.siteName ?? DEFAULT_ADMIN_NAME

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:hidden",
        isMobile && "animate-slide-down"
      )}
    >
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 h-10 w-10"
            onClick={onMenuClick}
            aria-label="Open menu"
            aria-haspopup="dialog"
          >
            <Menu className="size-6" />
          </Button>
          <div className="flex items-center gap-2">
            {branding.logo ? (
              <img
                className="size-8 rounded-md object-contain"
                src={branding.logo.url}
                alt=""
              />
            ) : (
              <div className="flex size-8 items-center justify-center overflow-hidden rounded-lg bg-primary text-primary-foreground">
                <svg
                  className="size-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
            )}
            <span className="truncate font-semibold">
              {branding.siteName ?? DEFAULT_ADMIN_NAME}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-sm font-medium text-foreground sm:block">
            {sectionLabel}
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10">
                <Avatar className="size-8">
                  <AvatarImage src={branding.logo?.url} alt="" />
                  <AvatarFallback className="text-xs">
                    {userName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <ChevronDown className="ml-1 size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs">Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {userMenuItems.map((item) => (
                <DropdownMenuItem
                  key={item.label}
                  onClick={() => {
                    if (item.href !== "#") window.location.href = item.href
                  }}
                  className={cn(
                    "text-sm",
                    item.variant === "destructive" &&
                      "text-destructive focus:text-destructive"
                  )}
                >
                  {item.icon && (
                    <item.icon className="mr-2 size-4" aria-hidden="true" />
                  )}
                  {item.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="flex items-center gap-2 text-sm"
              >
                {theme === "dark" ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
