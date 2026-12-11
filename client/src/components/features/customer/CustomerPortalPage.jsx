import { useState, useEffect, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { CircleCheck, Wifi, Coins, Camera } from "lucide-react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { DEFAULT_CUSTOMER_NAME } from "@/components/features/appearance/appearanceDefaults.js"
import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { CubeLoader } from "@/components/features/loading/CubeLoader.jsx"
import { FormField } from "@/components/features/shared/FormField.jsx"
import { apiRequest } from "@/lib/api.js"
import { CoinInsertion } from "./CoinInsertion.jsx"
import { QRScanner } from "./QRScanner.jsx"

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
  const [searchParams, setSearchParams] = useSearchParams()
  const [code, setCode] = useState(() => searchParams.get("code") || "")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [mode, setMode] = useState("voucher") // "voucher" or "coins"
  const [showScanner, setShowScanner] = useState(false)
  const { branding } = useAppearance()
  const codeInitialized = useRef(false)

  // Clear code from URL after reading it once
  useEffect(() => {
    if (!codeInitialized.current && searchParams.get("code")) {
      codeInitialized.current = true
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const handleScannedCode = (scannedCode) => {
    setCode(scannedCode)
    setShowScanner(false)
    setMessage("")
  }

  const handleCodeChange = (event) => {
    setCode(event.target.value)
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

  const handleCoinSuccess = (result) => {
    if (result?.totalPesos) {
      setMessage(
        `₱${result.totalPesos} paid. ${result.formattedDuration} of Wi-Fi added.`
      )
    }
    setMode("voucher")
  }

  return (
    <AppLayout showTopbar={false}>
      {/* Centered card: roomy on desktop, full width with 16px gutters on a
          phone. The min height keeps it in the middle of the screen. */}
      <div className="mx-auto flex min-h-[calc(100svh-7rem)] w-full max-w-md flex-col justify-center">
        <div className="space-y-5 rounded-2xl border border-border bg-card/90 p-5 text-card-foreground shadow-sm backdrop-blur-sm sm:p-8">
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
              Choose how you want to get connected.
            </p>
          </header>

          {/* Mode toggle */}
          <div className="flex gap-2 rounded-lg border border-border bg-muted/30 p-1">
            <Button
              type="button"
              variant={mode === "voucher" ? "default" : "ghost"}
              className="flex-1"
              onClick={() => setMode("voucher")}
            >
              <Wifi className="mr-2 size-4" aria-hidden="true" />
              Redeem Voucher
            </Button>
            <Button
              type="button"
              variant={mode === "coins" ? "default" : "ghost"}
              className="flex-1"
              onClick={() => setMode("coins")}
            >
              <Coins className="mr-2 size-4" aria-hidden="true" />
              Insert Coins
            </Button>
          </div>

          {mode === "voucher" ? (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <FormField
                id={CODE_FIELD_ID}
                label="Coupon code"
                hint="Letters, numbers, and hyphens only."
                error={error}
              >
                <div className="flex gap-2">
                  <input
                    id={CODE_FIELD_ID}
                    name="code"
                    value={code}
                    onChange={handleCodeChange}
                    placeholder="e.g. WIFI-1234-ABCD"
                    className="h-12 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-base tracking-wide outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${CODE_FIELD_ID}-${error ? "error" : "hint"}`}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    maxLength={100}
                    readOnly={submitting}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 shrink-0 px-4"
                    onClick={() => setShowScanner(true)}
                    disabled={submitting}
                    aria-label="Scan QR code"
                  >
                    <Camera className="size-4" />
                  </Button>
                </div>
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
          ) : (
            <CoinInsertion onSuccess={handleCoinSuccess} onError={setError} />
          )}
        </div>
      </div>

      {/* QR Scanner Modal */}
      {showScanner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowScanner(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="scanner-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-card p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <QRScanner
              onScan={handleScannedCode}
              onClose={() => setShowScanner(false)}
            />
          </div>
        </div>
      )}
    </AppLayout>
  )
}
