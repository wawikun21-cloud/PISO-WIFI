import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DurationInput } from "./DurationInput.jsx"
import { Modal } from "./Modal.jsx"
import {
  durationError,
  isoToLocalInput,
  localInputToIso,
} from "./couponFormat.js"

// Edits a single coupon, or a whole batch when `isBatch` is set. For a batch
// the changes apply to every coupon in it that is still unused.
export function CouponEditDialog({ item, isBatch = false, onSave, onClose }) {
  const [name, setName] = useState(item.batchName ?? "")
  const [duration, setDuration] = useState(item.durationSeconds)
  const [expiry, setExpiry] = useState(isoToLocalInput(item.redeemBy))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const durationProblem = durationError(duration)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isBatch && !name.trim()) {
      setError("A batch name is required.")
      return
    }
    if (durationProblem) return

    const changes = {}
    if (isBatch && name.trim() !== item.batchName) {
      changes.batchName = name.trim()
    }
    if (duration !== item.durationSeconds) {
      changes.durationSeconds = duration
    }
    // Compared as typed (to the minute): an untouched date is not sent again,
    // because the server rejects a date that is already in the past.
    if (expiry !== isoToLocalInput(item.redeemBy)) {
      changes.redeemBy = localInputToIso(expiry)
    }
    if (Object.keys(changes).length === 0) {
      onClose()
      return
    }

    setSaving(true)
    setError("")
    try {
      await onSave(changes)
    } catch (saveError) {
      setError(saveError.message)
      setSaving(false)
    }
  }

  const formId = `edit-form-${isBatch ? "batch" : "coupon"}-${item.id}`

  return (
    <Modal
      title={isBatch ? "Edit batch" : "Edit coupon"}
      description={
        isBatch
          ? "Changes apply to every unused coupon in this batch. Redeemed coupons keep their time."
          : "Only unused or expired coupons can be edited. A new redeem-by date makes an expired coupon usable again."
      }
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={saving || Boolean(durationProblem)}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="grid gap-4">
        {isBatch ? (
          <label className="text-sm font-medium">
            Batch name
            <input
              value={name}
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3"
            />
          </label>
        ) : null}
        <DurationInput
          label="Duration"
          value={duration}
          onChange={setDuration}
          error={durationProblem}
        />
        <div>
          <label className="text-sm font-medium" htmlFor={`${formId}-expiry`}>
            Redeem by (optional)
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id={`${formId}-expiry`}
              type="datetime-local"
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
              className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3"
            />
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setExpiry("")}
              disabled={!expiry}
            >
              No expiry
            </Button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
