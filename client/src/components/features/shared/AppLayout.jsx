import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider.jsx"

export function AppLayout({ title, children, showTopbar = true }) {
  const { theme, setTheme } = useTheme()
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
    <div className="min-h-svh bg-background text-foreground">
      {showTopbar ? (
        <header className="border-b border-border">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 p-4">
            <Link className="font-semibold" to="/">
              Wi-Fi Coupon Portal
            </Link>
            <div className="flex items-center gap-2">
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
        {title ? (
          <h1 className="mb-6 text-3xl font-semibold">{title}</h1>
        ) : null}
        {children}
      </main>
    </div>
  )
}
