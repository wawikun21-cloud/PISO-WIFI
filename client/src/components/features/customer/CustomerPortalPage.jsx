import { useState } from "react"
import { CircleCheck, Wifi } from "lucide-react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { DEFAULT_CUSTOMER_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { CubeLoader } from "@/components/features/loading/CubeLoader.jsx"
import { FormField } from "@/components/features/shared/FormField.jsx"
import { apiRequest } from "@/lib/api.js"

const redemptionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(10, "Enter a valid coupon code")
    .max(100, "Coupon code is too long")
    .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers, and hyphens only"),
})

const CODE_FIELD_ID = "voucher-code"

export function CustomerPortalPage() {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const { branding } = useAppearance()

  const handleCodeChange = (event) => {
    setCode(event.target.value)
    // A success message about the previous code would be misleading now.
    setMessage("")
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) {
      return
    }
    setError("")
    setMessage("")

    const result = redemptionSchema.safeParse({ code })
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid voucher code")
      return
    }

    setSubmitting(true)
    try {
      const data = await apiRequest("/api/coupons/redeem", {
        method: "POST",
        body: { code: result.data.code },
      })
      setMessage(data.message || "Voucher redeemed successfully.")
      setCode("")
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppLayout showTopbar={false}>
      {/* Centered card: roomy on desktop, full width with 16px gutters on a
          phone. The min height keeps it in the middle of the screen. */}
      <div className="mx-auto flex min-h-[calc(100svh-7rem)] w-full max-w-md flex-col justify-center">
        <form
          className="space-y-5 rounded-2xl border border-border bg-card/90 p-5 text-card-foreground shadow-sm backdrop-blur-sm sm:p-8"
          onSubmit={handleSubmit}
        >
          <header className="space-y-3 text-center">
            <div
              className="mx-auto flex size-14 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-foreground"
              aria-hidden="true"
            >
              {branding.logo ? (
                <img
                  className="size-full object-contain"
                  src={branding.logo.url}
                  alt=""
                />
              ) : (
                <Wifi className="size-7" />
              )}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {branding.siteName ?? DEFAULT_CUSTOMER_NAME}
            </h1>
            <p className="text-sm text-balance text-muted-foreground sm:text-base">
              Enter your coupon code to get connected.
            </p>
          </header>

          <FormField
            id={CODE_FIELD_ID}
            label="Coupon code"
            hint="Letters, numbers, and hyphens only."
            error={error}
          >
            <input
              id={CODE_FIELD_ID}
              name="code"
              value={code}
              onChange={handleCodeChange}
              placeholder="e.g. WIFI-1234-ABCD"
              // 16px text stops iOS Safari from zooming in when focused.
              className="h-12 w-full rounded-lg border border-input bg-background px-3 font-mono text-base tracking-wide outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
              aria-invalid={Boolean(error)}
              aria-describedby={`${CODE_FIELD_ID}-${error ? "error" : "hint"}`}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={100}
              readOnly={submitting}
            />
          </FormField>

          {message ? (
            <div
              className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm"
              role="status"
            >
              <CircleCheck
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{message}</p>
            </div>
          ) : null}

          <Button
            type="submit"
            className="h-12 w-full text-base"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? (
              <>
                <CubeLoader
                  className="size-8"
                  tone="onPrimary"
                  strokeWidth={0.2}
                />
                Redeeming...
              </>
            ) : (
              "Redeem Voucher"
            )}
          </Button>
        </form>
      </div>
    </AppLayout>
  )
}
