import { cn } from "@/lib/utils.js"
import { AppShell } from "./AppShell.jsx"

export function AppLayout({ title, children, showTopbar = true }) {
  return (
    <AppShell showTopbar={showTopbar}>
      <div
        className={cn(
          "mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8",
          !showTopbar && "pt-0"
        )}
      >
        {/* Over a picture, a soft panel keeps tables and forms readable. */}
        <div
          className={cn(
            "min-h-[calc(100vh-4rem)]",
            showTopbar &&
              "rounded-xl bg-background/85 p-4 backdrop-blur-sm sm:p-6"
          )}
        >
          {title ? (
            <h1 className="mb-6 text-3xl font-semibold">{title}</h1>
          ) : null}
          {children}
        </div>
      </div>
    </AppShell>
  )
}
