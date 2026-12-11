import { cn } from "@/lib/utils.js"
import { useNavigation } from "./NavigationContext.jsx"
import { createMenuItems } from "./navigationConfig.js"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus } from "lucide-react"

export function FloatingCreateButton() {
  const { isMobile } = useNavigation()

  if (!isMobile) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn(
            "fixed bottom-20 left-1/2 z-50 h-14 w-14 -translate-x-1/2 rounded-full shadow-lg",
            "bg-primary text-primary-foreground",
            "hover:bg-primary/90",
            "transition-all duration-200",
            "animate-fab-in",
            "lg:hidden"
          )}
          aria-label="Create new"
        >
          <Plus className="size-7" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        className="bottom-20 w-56"
        side="bottom"
      >
        <DropdownMenuLabel className="text-xs">Create New</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {createMenuItems.map((item) => (
          <DropdownMenuItem
            key={item.action}
            onClick={() => {
              if (item.href !== "#") window.location.href = item.href
            }}
            className="text-sm"
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
