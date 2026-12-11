import { Check, ChevronsUpDown, LogOut, Monitor, Moon, Sun } from "lucide-react"
import { cn } from "@/lib/utils.js"
import { useAppStore } from "@/store/appStore.js"
import { useTheme } from "@/components/theme-provider.jsx"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { DEFAULT_ADMIN_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

// Signed-in admin card at the bottom of the menu. It opens the theme choice
// and Log out, which the desktop layout had no way to reach before.
export function AccountMenu({ collapsed = false }) {
  const { branding } = useAppearance()
  const { theme, setTheme } = useTheme()
  const user = useAppStore((state) => state.user)
  const siteName = branding?.siteName ?? DEFAULT_ADMIN_NAME
  const username = user?.username ?? "Admin"

  const trigger = (
    <button
      type="button"
      aria-label={collapsed ? `Account menu for ${username}` : undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors outline-none",
        "hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "data-popup-open:bg-sidebar-accent",
        collapsed && "justify-center"
      )}
    >
      <Avatar className="size-9">
        <AvatarImage src={branding?.logo?.url} alt="" />
        <AvatarFallback className="text-sm font-medium">
          {username.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      {collapsed ? null : (
        <>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-medium">
              {username}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {siteName}
            </span>
          </span>
          <ChevronsUpDown
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </>
      )}
    </button>
  )

  return (
    <DropdownMenu>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger render={<DropdownMenuTrigger render={trigger} />} />
          <TooltipContent side="right">{username}</TooltipContent>
        </Tooltip>
      ) : (
        <DropdownMenuTrigger render={trigger} />
      )}
      <DropdownMenuContent
        side={collapsed ? "right" : "top"}
        align={collapsed ? "end" : "start"}
        className="w-56"
      >
        <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">
          Appearance
        </p>
        {THEMES.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem key={value} onClick={() => setTheme(value)}>
            <Icon aria-hidden="true" />
            {label}
            {theme === value ? (
              <Check className="ml-auto" aria-label="Selected" />
            ) : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            window.location.href = "/logout"
          }}
        >
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
