import { AccountMenu } from "./AccountMenu.jsx"
import { BrandMark } from "./BrandMark.jsx"
import { SidebarNav } from "./SidebarNav.jsx"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"

// Opened by the hamburger button in the mobile header. It holds the same menu
// as the desktop sidebar and closes itself once a page is chosen.
export function MobileNavDrawer({ open, onOpenChange }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 p-0">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-4 pr-14">
          <SheetTitle className="sr-only">Main navigation</SheetTitle>
          <SheetDescription className="sr-only">Choose a page</SheetDescription>
          <BrandMark />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SidebarNav onNavigate={() => onOpenChange(false)} />
        </div>
        <div className="shrink-0 border-t border-border p-3">
          <AccountMenu />
        </div>
      </SheetContent>
    </Sheet>
  )
}
