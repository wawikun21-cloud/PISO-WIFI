import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider.jsx"
import { PageBackground } from "@/components/features/appearance/PageBackground.jsx"
import { DEFAULT_ADMIN_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { cn } from "@/lib/utils.js"

export function AppLayout({ title, children, showTopbar = true }) {
  const { theme, setTheme } = useTheme()
  const { branding, page } = useAppearance()
  const hasBackground = Boolean(page.backgroundDesktop || page.backgroundMobile)

  const themeToggle = (
    <Button
      variant="outline"
      size="sm"
      aria-label="Toggle dark mode"
      aria-pressed={theme === "dark"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? "Light" : "Dark"}
    </Button>
  )

  return (
    // "isolate" keeps the background layer (z-index -10) above this page's own
    // background color but below its content.
    <div className="relative isolate min-h-svh bg-background text-foreground">
      <PageBackground />
      {showTopbar ? (
        <header
          className={cn(
            "border-b border-border",
            hasBackground && "bg-background/80 backdrop-blur-sm"
          )}
        >
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
            <Link className="flex items-center gap-2 font-semibold" to="/">
              {branding.logo ? (
                <img
                  className="size-8 rounded-md object-contain"
                  src={branding.logo.url}
                  alt=""
                />
              ) : null}
              {branding.siteName ?? DEFAULT_ADMIN_NAME}
            </Link>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link
                className="text-sm underline-offset-4 hover:underline"
                to="/customer"
              >
                Customer
              </Link>
              <Link
                className="text-sm underline-offset-4 hover:underline"
                to="/admin"
              >
                Admin
              </Link>
              <Link
                className="text-sm underline-offset-4 hover:underline"
                to="/admin/appearance"
              >
                Appearance
              </Link>
              {themeToggle}
            </div>
          </nav>
        </header>
      ) : (
        <div className="fixed top-4 right-4 z-10">{themeToggle}</div>
      )}
      <main
        className={
          showTopbar
            ? "mx-auto w-full max-w-6xl p-4 sm:p-6"
            : "mx-auto w-full max-w-6xl px-4 pt-16 pb-4 sm:px-6 sm:pt-20 sm:pb-6"
        }
      >
        {/* Over a picture, a soft panel keeps tables and forms readable. */}
        <div
          className={cn(
            hasBackground &&
              showTopbar &&
              "rounded-xl bg-background/85 p-4 backdrop-blur-sm sm:p-6"
          )}
        >
          {title ? (
            <h1 className="mb-6 text-3xl font-semibold">{title}</h1>
          ) : null}
          {children}
        </div>
      </main>
    </div>
  )
}
