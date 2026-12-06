import { useState } from "react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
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

export function CustomerPortalPage() {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError("")
    setMessage("")

    const result = redemptionSchema.safeParse({ code })
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid voucher code")
      return
    }

    try {
      const data = await apiRequest("/api/coupons/redeem", {
        method: "POST",
        body: { code: result.data.code },
      })
      setMessage(data.message || "Voucher redeemed successfully.")
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <AppLayout title="Wi-Fi Portal">
      <form
        className="mx-auto max-w-md space-y-5 rounded-lg border border-border p-5"
        onSubmit={handleSubmit}
      >
        <FormField id="voucher-code" label="Coupon code" error={error}>
          <input
            id="voucher-code"
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3"
            aria-invalid={Boolean(error)}
          />
        </FormField>
        {message ? (
          <p className="text-sm text-primary" role="status">
            {message}
          </p>
        ) : null}
        <Button type="submit" className="w-full">
          Redeem Voucher
        </Button>
      </form>
    </AppLayout>
  )
}
