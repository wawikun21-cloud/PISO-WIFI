import { useState } from "react"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { Button } from "@/components/ui/button"
import { BatchCard } from "./BatchCard.jsx"
import { ConfirmDialog } from "./ConfirmDialog.jsx"
import { CouponCard } from "./CouponCard.jsx"
import { CouponEditDialog } from "./CouponEditDialog.jsx"
import { DurationInput } from "./DurationInput.jsx"
import { Pagination } from "./Pagination.jsx"
import { QrPreviewDialog } from "./QrPreviewDialog.jsx"
import { durationError } from "./couponFormat.js"
import { useCouponAdmin } from "./useCouponAdmin.js"

const STATUS_FILTERS = [
  ["", "All"],
  ["unused", "Unused"],
  ["redeemed", "Redeemed"],
  ["expired", "Expired"],
  ["revoked", "Revoked"],
]

function EmptyState({ children }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  )
}

export function AdminDashboardPage() {
  const admin = useCouponAdmin()
  const [form, setForm] = useState({
    batchName: "",
    quantity: 10,
    durationSeconds: 3600,
  })
  const [generating, setGenerating] = useState(false)
  // Which dialog is open: { type: "editCoupon" | "editBatch" | ..., item }
  const [dialog, setDialog] = useState(null)
  const closeDialog = () => setDialog(null)

  const selectedBatch = admin.batches.find(
    (batch) => batch.id === admin.selectedBatchId
  )
  const formDurationError = durationError(form.durationSeconds)

  const handleGenerate = async (event) => {
    event.preventDefault()
    if (!form.batchName.trim()) {
      admin.notify("A batch name is required.", "error")
      return
    }
    if (formDurationError) {
      admin.notify(formDurationError, "error")
      return
    }
    setGenerating(true)
    try {
      await admin.generateBatch({
        batchName: form.batchName.trim(),
        quantity: Number(form.quantity),
        durationSeconds: form.durationSeconds,
      })
      setForm((current) => ({ ...current, batchName: "" }))
    } catch (error) {
      admin.fail(error)
    } finally {
      setGenerating(false)
    }
  }

  // Runs a dialog's action, then closes it. Errors stay inside the dialog.
  const thenClose = (action) => async () => {
    await action()
    closeDialog()
  }

  return (
    <AppLayout title="Admin Dashboard">
      <form
        className="grid gap-4 rounded-xl border border-border p-5 md:grid-cols-[1fr_8rem_auto_auto]"
        onSubmit={handleGenerate}
      >
        <label className="text-sm font-medium">
          Batch name
          <input
            value={form.batchName}
            maxLength={100}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                batchName: event.target.value,
              }))
            }
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        <label className="text-sm font-medium">
          Quantity
          <input
            type="number"
            min="1"
            max="500"
            value={form.quantity}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                quantity: event.target.value,
              }))
            }
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
          />
        </label>
        <DurationInput
          label="Duration"
          value={form.durationSeconds}
          onChange={(durationSeconds) =>
            setForm((current) => ({ ...current, durationSeconds }))
          }
          error={formDurationError}
        />
        <Button
          className="self-start md:mt-7"
          size="lg"
          type="submit"
          disabled={generating}
        >
          {generating ? "Generating…" : "Generate"}
        </Button>
      </form>

      {admin.message ? (
        <p
          className={`mt-4 text-sm ${admin.message.type === "error" ? "text-destructive" : ""}`}
          role={admin.message.type === "error" ? "alert" : "status"}
        >
          {admin.message.text}
        </p>
      ) : null}

      <section className="mt-8" aria-labelledby="batches-heading">
        <h2 id="batches-heading" className="mb-3 text-lg font-semibold">
          Batches
        </h2>
        {admin.batches.length === 0 && !admin.batchesLoading ? (
          <EmptyState>
            No batches yet. Generate your first one above.
          </EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {admin.batches.map((batch) => (
              <BatchCard
                key={batch.id}
                batch={batch}
                selected={batch.id === admin.selectedBatchId}
                onView={(item) =>
                  item.id === admin.selectedBatchId
                    ? admin.closeBatch()
                    : admin.selectBatch(item.id)
                }
                onEdit={(item) => setDialog({ type: "editBatch", item })}
                onExport={(item) => admin.exportBatch(item.id)}
                onDelete={(item) => setDialog({ type: "deleteBatch", item })}
              />
            ))}
          </div>
        )}
        <Pagination
          pagination={admin.batchPagination}
          onPage={admin.loadBatches}
          label="Batch pages"
          disabled={admin.batchesLoading}
        />
      </section>

      {selectedBatch ? (
        <section className="mt-10" aria-labelledby="coupons-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="coupons-heading" className="text-lg font-semibold">
              Coupons in “{selectedBatch.batchName}”
            </h2>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Filter by status"
            >
              {STATUS_FILTERS.map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={admin.statusFilter === value ? "default" : "outline"}
                  aria-pressed={admin.statusFilter === value}
                  onClick={() => admin.changeStatusFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {admin.coupons.length === 0 && !admin.couponsLoading ? (
            <EmptyState>No coupons match this filter.</EmptyState>
          ) : (
            <div
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy={admin.couponsLoading}
            >
              {admin.coupons.map((coupon) => (
                <CouponCard
                  key={coupon.id}
                  coupon={coupon}
                  onPreview={(item) => setDialog({ type: "preview", item })}
                  onEdit={(item) => setDialog({ type: "editCoupon", item })}
                  onRevoke={(item) => setDialog({ type: "revoke", item })}
                  onDelete={(item) => setDialog({ type: "deleteCoupon", item })}
                />
              ))}
            </div>
          )}
          <Pagination
            pagination={admin.couponPagination}
            onPage={admin.goToCouponPage}
            label="Coupon pages"
            disabled={admin.couponsLoading}
          />
        </section>
      ) : null}

      {dialog?.type === "preview" ? (
        <QrPreviewDialog
          code={dialog.item.code}
          title={`Coupon #${dialog.item.id}`}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.type === "editCoupon" ? (
        <CouponEditDialog
          key={dialog.item.id}
          item={dialog.item}
          onClose={closeDialog}
          onSave={(changes) =>
            thenClose(() => admin.updateCoupon(dialog.item.id, changes))()
          }
        />
      ) : null}
      {dialog?.type === "editBatch" ? (
        <CouponEditDialog
          item={dialog.item}
          isBatch
          onClose={closeDialog}
          onSave={(changes) =>
            thenClose(() => admin.updateBatch(dialog.item.id, changes))()
          }
        />
      ) : null}
      {dialog?.type === "revoke" ? (
        <ConfirmDialog
          title="Revoke this coupon?"
          description="A revoked coupon can no longer be redeemed. This cannot be undone."
          confirmLabel="Revoke coupon"
          onClose={closeDialog}
          onConfirm={thenClose(() => admin.revokeCoupon(dialog.item.id))}
        />
      ) : null}
      {dialog?.type === "deleteCoupon" ? (
        <ConfirmDialog
          title="Delete this coupon?"
          description="The coupon is removed permanently and its QR code stops working."
          confirmLabel="Delete coupon"
          onClose={closeDialog}
          onConfirm={thenClose(() => admin.deleteCoupon(dialog.item.id))}
        />
      ) : null}
      {dialog?.type === "deleteBatch" ? (
        <ConfirmDialog
          title={`Delete “${dialog.item.batchName}”?`}
          description={
            dialog.item.statusCounts.redeemed > 0
              ? "This batch has redeemed coupons, so it cannot be deleted. Revoke or delete its unused coupons instead."
              : `All ${dialog.item.totalCoupons} coupons in this batch are removed permanently.`
          }
          confirmLabel="Delete batch"
          onClose={closeDialog}
          onConfirm={thenClose(() => admin.deleteBatch(dialog.item.id))}
        />
      ) : null}
    </AppLayout>
  )
}
