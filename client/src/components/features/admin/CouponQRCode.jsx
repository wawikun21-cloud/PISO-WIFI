import { useEffect, useState } from "react"
import QRCode from "qrcode"
import { buildCouponUrl } from "./couponFormat.js"

// Draws the QR code for a coupon. It is rendered at twice the shown size so it
// stays sharp on high-density screens and when downloaded.
export function CouponQRCode({
  couponCode,
  size = 128,
  className = "",
  onReady,
}) {
  const [state, setState] = useState({ code: null, dataUrl: "", error: null })

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(buildCouponUrl(couponCode), {
      width: size * 2,
      margin: 1,
      color: { dark: "#000000", light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (cancelled) return
        setState({ code: couponCode, dataUrl, error: null })
        onReady?.(dataUrl)
      })
      .catch((error) => {
        if (cancelled) return
        console.error("QR code generation failed:", error)
        setState({ code: couponCode, dataUrl: "", error: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [couponCode, size, onReady])

  const style = { width: size, height: size }

  if (state.code === couponCode && state.error) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 ${className}`}
        style={style}
        role="alert"
      >
        <span className="p-2 text-center text-xs text-destructive">
          QR generation failed
        </span>
      </div>
    )
  }

  if (state.code !== couponCode || !state.dataUrl) {
    return (
      <div
        className={`flex animate-pulse items-center justify-center rounded-lg border border-border bg-muted/30 ${className}`}
        style={style}
        aria-busy="true"
      />
    )
  }

  return (
    <img
      src={state.dataUrl}
      alt="QR code for this coupon"
      className={`rounded-lg border border-border bg-white ${className}`}
      style={style}
      decoding="async"
    />
  )
}
