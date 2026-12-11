import { Download, EyeOff, Pencil, QrCode, Ticket, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CouponQRCode } from "./CouponQRCode.jsx"
import { formatDateTime, formatDuration } from "./couponFormat.js"

const COUNTS = [
  ["unused", "Unused", "text-emerald-700 dark:text-emerald-400"],
  ["redeemed", "Redeemed", "text-foreground"],
  ["expired", "Expired", "text-amber-700 dark:text-amber-400"],
  ["revoked", "Revoked", "text-destructive"],
]

export function BatchCard({
  batch,
  selected,
  onView,
  onEdit,
  onExport,
  onDelete,
}) {
  return (
    <article
      className={`flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground ${
        selected ? "border-primary ring-2 ring-primary/30" : "border-border"
      }`}
      aria-label={`Batch ${batch.batchName}`}
    >
      <div className="flex gap-3">
        {batch.thumbnailCode ? (
          <CouponQRCode couponCode={batch.thumbnailCode} size={80} />
        ) : (
          <div
            className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-muted-foreground"
            role="img"
            aria-label="No unused coupon to preview"
          >
            <QrCode className="size-6 opacity-40" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold" title={batch.batchName}>
            {batch.batchName}
          </h3>
          <p
            className="font-mono text-sm"
            title="Days : Hours : Minutes : Seconds"
          >
            {formatDuration(batch.durationSeconds)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {batch.totalCoupons} coupon{batch.totalCoupons === 1 ? "" : "s"} ·
            Created {formatDateTime(batch.createdAt)}
          </p>
          <p className="text-xs text-muted-foreground">
            {batch.redeemBy
              ? `Redeem by ${formatDateTime(batch.redeemBy)}`
              : "No expiry"}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-4 gap-1 rounded-lg bg-muted/40 p-2 text-center">
        {COUNTS.map(([key, label, color]) => (
          <div key={key}>
            <dd className={`text-base font-semibold ${color}`}>
              {batch.statusCounts[key]}
            </dd>
            <dt className="text-[11px] text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={selected ? "default" : "outline"}
          onClick={() => onView(batch)}
          aria-pressed={selected}
        >
          {selected ? <EyeOff /> : <Ticket />}
          {selected ? "Hide coupons" : "View coupons"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onEdit(batch)}
        >
          <Pencil /> Edit
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onExport(batch)}
        >
          <Download /> Export
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={() => onDelete(batch)}
        >
          <Trash2 /> Delete
        </Button>
      </div>
    </article>
  )
}
