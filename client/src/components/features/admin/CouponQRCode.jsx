import { useEffect, useRef, useState } from "react"
import QRCode from "qrcode"

export function CouponQRCode({ couponCode, size = 128, className = "" }) {
  const [dataUrl, setDataUrl] = useState("")
  const [error, setError] = useState(null)
  const canvasRef = useRef(null)
  const generatedRef = useRef(false)

  useEffect(() => {
    if (generatedRef.current) return

    const generateQR = async () => {
      try {
        const url = `${window.location.origin}/?code=${encodeURIComponent(couponCode)}`
        const result = await QRCode.toDataURL(url, {
          width: size,
          margin: 2,
          color: {
            dark: "#000000",
            light: "#ffffff",
          },
          errorCorrectionLevel: "M",
        })
        setDataUrl(result)
        generatedRef.current = true
      } catch (err) {
        setError(err.message)
        console.error("QR code generation failed:", err)
      }
    }

    generateQR()
  }, [couponCode, size])

  if (error) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 ${className}`}
        style={{ width: size, height: size }}
        role="alert"
      >
        <span className="p-2 text-center text-xs text-destructive">
          QR generation failed
        </span>
      </div>
    )
  }

  if (!dataUrl) {
    return (
      <div
        className={`flex animate-pulse items-center justify-center rounded-lg border border-border bg-muted/30 ${className}`}
        style={{ width: size, height: size }}
        aria-busy="true"
      >
        <span className="text-xs text-muted-foreground">Generating QR…</span>
      </div>
    )
  }

  return (
    <img
      ref={canvasRef}
      src={dataUrl}
      alt={`QR code for coupon ${couponCode}`}
      className={`rounded-lg border border-border bg-white ${className}`}
      style={{ width: size, height: size }}
      decoding="async"
    />
  )
}
