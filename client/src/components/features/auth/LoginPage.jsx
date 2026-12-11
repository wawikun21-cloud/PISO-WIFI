import { useState } from "react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { FormField } from "@/components/features/shared/FormField.jsx"
import { apiRequest } from "@/lib/api.js"
import { useAppStore } from "@/store/appStore.js"
import { useNavigate } from "react-router-dom"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { PageBackground } from "@/components/features/appearance/PageBackground.jsx"
import { DEFAULT_ADMIN_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { Wifi } from "lucide-react"

const loginSchema = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().min(1).max(200),
})

export function LoginPage() {
  const [values, setValues] = useState({ username: "", password: "" })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const setUser = useAppStore((state) => state.setUser)
  const navigate = useNavigate()
  const { branding } = useAppearance()

  const handleChange = (event) => {
    setValues((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    const result = loginSchema.safeParse(values)
    if (!result.success) {
      const fieldErrors = {}
      for (const issue of result.error.issues) {
        fieldErrors[issue.path[0]] = issue.message
      }
      setErrors(fieldErrors)
      return
    }
    setErrors({})
    setIsLoading(true)
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: result.data,
      })
      setUser(data.admin)
      navigate("/admin", { replace: true })
    } catch (requestError) {
      setErrors({ password: requestError.message })
    } finally {
      setIsLoading(false)
    }
  }

  const siteName = branding.siteName ?? DEFAULT_ADMIN_NAME
  const logoUrl = branding.logo?.url

  return (
    <div className="relative isolate min-h-svh flex items-center justify-center bg-background text-foreground">
      <PageBackground />
      
      <main className="relative z-10 w-full max-w-md px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-8 rounded-2xl border border-border bg-card/90 p-6 shadow-xl backdrop-blur-sm sm:p-10">
          {/* Logo & Brand */}
          <div className="space-y-4 text-center">
            <div className="mx-auto flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-foreground">
              {logoUrl ? (
                <img className="size-full object-contain" src={logoUrl} alt="" />
              ) : (
                <Wifi className="size-8" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">{siteName}</h1>
              <p className="mt-2 text-sm text-muted-foreground">Admin sign in</p>
            </div>
          </div>

          {/* Login Form */}
          <form className="space-y-5" onSubmit={submitLogin}>
            <FormField id="username" label="Username" error={errors.username}>
              <input
                id="username"
                name="username"
                type="text"
                value={values.username}
                onChange={handleChange}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                aria-invalid={Boolean(errors.username)}
                aria-describedby={errors.username ? "username-error" : undefined}
                autoComplete="username"
                autoFocus
                disabled={isLoading}
              />
            </FormField>

            <FormField id="password" label="Password" error={errors.password}>
              <input
                id="password"
                name="password"
                type="password"
                value={values.password}
                onChange={handleChange}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "password-error" : undefined}
                autoComplete="current-password"
                disabled={isLoading}
              />
            </FormField>

            <Button
              type="submit"
              className="w-full h-11 text-base"
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <>
                  <svg
                    className="mr-2 h-4 w-4 animate-spin"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing in…
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          {/* Footer hint */}
          <p className="text-center text-xs text-muted-foreground">
            Use your admin credentials to access the dashboard.
          </p>
        </div>
      </main>
    </div>
  )
}