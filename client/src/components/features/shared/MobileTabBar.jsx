import { cn } from "@/lib/utils.js"
import { useNavigation } from "./NavigationContext.jsx"
import { SECTIONS } from "./navigationConfig.js"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { MoreHorizontal } from "lucide-react"

export function MobileTabBar() {
  const {
    activeSection,
    setActiveSection,
    isMobile,
    mobileTabSections,
    mobileMoreSections,
    navigationSections,
  } = useNavigation()

  if (!isMobile) return null

  const tabSections = navigationSections.filter((s) =>
    mobileTabSections.includes(s.id)
  )
  const moreSections = navigationSections.filter((s) =>
    mobileMoreSections.includes(s.id)
  )

  const isMoreActive = activeSection === SECTIONS.SETTINGS

  return (
    <>
      {/* Bottom Tab Bar */}
      <nav
        className="pb-safe fixed right-0 bottom-0 left-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Bottom navigation"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {tabSections.map((section) => (
            <Button
              key={section.id}
              variant={activeSection === section.id ? "default" : "ghost"}
              size="icon"
              className={cn(
                "h-12 w-12 rounded-full transition-all",
                activeSection === section.id
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground"
              )}
              onClick={() => setActiveSection(section.id)}
              aria-current={activeSection === section.id ? "page" : undefined}
              aria-label={section.label}
            >
              <section.icon className="size-6" aria-hidden="true" />
            </Button>
          ))}

          {/* Center FAB Space */}
          <div className="h-12 w-12" aria-hidden="true" />

          {/* More Button */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-12 w-12 rounded-full transition-all",
                  isMoreActive
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground"
                )}
                aria-label="More options"
              >
                <MoreHorizontal className="size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent
              className="bottom-0 w-full max-w-sm rounded-t-[1.5rem] p-4"
              side="bottom"
            >
              <SheetHeader>
                <SheetTitle>More</SheetTitle>
                <SheetDescription>Additional sections</SheetDescription>
              </SheetHeader>
              <Separator className="my-4" />
              <nav className="space-y-2" aria-label="More sections">
                {moreSections.map((section) => (
                  <Button
                    key={section.id}
                    variant={
                      activeSection === section.id ? "default" : "outline"
                    }
                    className={cn(
                      "w-full justify-start gap-3 rounded-lg px-4 py-3 text-sm font-medium",
                      activeSection === section.id &&
                        "bg-primary text-primary-foreground"
                    )}
                    onClick={() => setActiveSection(section.id)}
                    aria-current={
                      activeSection === section.id ? "page" : undefined
                    }
                  >
                    <section.icon
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{section.label}</span>
                  </Button>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      {/* Content padding to avoid tab bar overlap */}
      <div
        className="pb-safe h-20 lg:hidden"
        aria-hidden="true"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      />
    </>
  )
}
