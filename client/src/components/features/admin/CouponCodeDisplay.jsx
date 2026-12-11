import { useState, useCallback } from "react"
import { Copy, Check, Eye, EyeOff, QrCode, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CouponQRCode } from "./CouponQRCode.jsx"

export function CouponCodeDisplay({ codes, onClear }) {
  const [showCodes, setShowCodes] = useState(true)
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [expandedIndex, setExpandedIndex] = useState(null)

  const copyToClipboard = useCallback(async (code, index) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 2000)
    } catch (err) {
      console.error("Failed to copy:", err)
    }
  }, [])

  const toggleCodeVisibility = useCallback((index) => {
    setExpandedIndex((prev) => (prev === index ? null : index))
  }, [])

  if (!codes || codes.length === 0) {
    return null
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <QrCode className="size-5" />
          Generated Coupons ({codes.length})
        </h3>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCodes(!showCodes)}
            aria-expanded={showCodes}
            aria-controls="coupon-codes-list"
          >
            {showCodes ? (
              <>
                <EyeOff className="mr-2 size-4" />
                Hide Codes
              </>
            ) : (
              <>
                <Eye className="mr-2 size-4" />
                Show Codes
              </>
            )}
          </Button>
          {onClear && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {showCodes && (
        <div
          id="coupon-codes-list"
          className="animate-slide-down space-y-3"
          role="region"
          aria-label="Generated coupon codes"
        >
          {codes.map((code, index) => (
            <div
              key={code}
              className="space-y-3 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base break-all text-foreground">
                      {code}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(code, index)}
                      aria-label={
                        copiedIndex === index ? "Copied" : "Copy to clipboard"
                      }
                      disabled={copiedIndex === index}
                    >
                      {copiedIndex === index ? (
                        <Check className="size-4 text-green-600" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleCodeVisibility(index)}
                      aria-label={
                        expandedIndex === index
                          ? "Hide QR code"
                          : "Show QR code"
                      }
                      aria-expanded={expandedIndex === index}
                    >
                      <QrCode className="size-4" />
                    </Button>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Scan with camera or copy code to redeem
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <CouponQRCode couponCode={code} size={100} />
                </div>
              </div>

              {expandedIndex === index && (
                <div className="animate-slide-down border-t border-border pt-2">
                  <div className="flex items-center justify-center">
                    <CouponQRCode couponCode={code} size={200} />
                  </div>
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    URL:{" "}
                    <code className="font-mono break-all">
                      {window.location.origin}/?code={code}
                    </code>
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!showCodes && (
        <div className="rounded-lg border border-border bg-muted/30 p-4 text-center">
          <AlertTriangle className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Codes are hidden. Click &ldquo;Show Codes&rdquo; to reveal.
          </p>
        </div>
      )}
    </div>
  )
}
