import { useState } from "react"
import { Ban, Check, Copy, Pencil, QrCode, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CouponQRCode } from "./CouponQRCode.jsx"
import {
  STATUS_STYLES,
  effectiveStatus,
  formatDateTime,
  formatDuration,
} from "./couponFormat.js"

function QrThumbnail({ coupon, status, onPreview }) {
  if (coupon.code && status === "unused") {
    return (
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Enlarge QR code for coupon ${coupon.id}`}
        className="group relative shrink-0 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <CouponQRCode couponCode={coupon.code} size={112} />
        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/45 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          Enlarge
        </span>
      </button>
    )
  }

  // Used, revoked and expired coupons no longer need a scannable code.
  const hint =
    status === "unused"
      ? "Made before QR codes were saved"
      : "QR code unavailable"
  return (
    <div
      className="flex size-28 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 p-2 text-center text-muted-foreground"
      role="img"
      aria-label={hint}
    >
      <QrCode className="size-6 opacity-40" aria-hidden="true" />
      <span className="text-[11px] leading-tight">{hint}</span>
    </div>
  )
}

export function CouponCard({ coupon, onPreview, onEdit, onRevoke, onDelete }) {
  const [copied, setCopied] = useState(false)
  const status = effectiveStatus(coupon)
  const editable = status === "unused" || status === "expired"
  const deletable = status !== "redeemed"

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  return (
    <article
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground"
      aria-label={`Coupon ${coupon.id}`}
    >
      <div className="flex gap-3">
        <QrThumbnail
          coupon={coupon}
          status={status}
          onPreview={() => onPreview(coupon)}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">#{coupon.id}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[status]}`}
            >
              {status}
            </span>
          </div>
          <p className="mt-2 text-[11px] tracking-wide text-muted-foreground uppercase">
            Duration
          </p>
          <p
            className="font-mono text-base leading-tight font-semibold"
            title="Days : Hours : Minutes : Seconds"
          >
            {formatDuration(coupon.durationSeconds)}
          </p>
          <p className="mt-2 text-[11px] tracking-wide text-muted-foreground uppercase">
            {status === "redeemed" ? "Redeemed" : "Redeem by"}
          </p>
          <p className="text-sm">
            {status === "redeemed"
              ? formatDateTime(coupon.redeemedAt)
              : coupon.redeemBy
                ? formatDateTime(coupon.redeemBy)
                : "No expiry"}
          </p>
        </div>
      </div>

      {coupon.code && status === "unused" ? (
        <div className="flex items-center gap-1 rounded-md bg-muted/50 py-1 pr-1 pl-2">
          <code className="min-w-0 flex-1 truncate font-mono text-xs">
            {coupon.code}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={copy}
            aria-label={copied ? "Copied" : "Copy coupon code"}
          >
            {copied ? <Check className="text-green-600" /> : <Copy />}
          </Button>
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(coupon)}
          disabled={!editable}
        >
          <Pencil /> Edit
        </Button>
        {status === "unused" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRevoke(coupon)}
          >
            <Ban /> Revoke
          </Button>
        ) : null}
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => onDelete(coupon)}
          disabled={!deletable}
          title={
            deletable ? undefined : "Redeemed coupons are kept for records"
          }
        >
          <Trash2 /> Delete
        </Button>
      </div>
    </article>
  )
}
