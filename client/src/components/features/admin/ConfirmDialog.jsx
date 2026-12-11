import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Modal } from "./Modal.jsx"

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}) {
  const [working, setWorking] = useState(false)
  const [error, setError] = useState("")

  const handleConfirm = async () => {
    setWorking(true)
    setError("")
    try {
      await onConfirm()
    } catch (confirmError) {
      setError(confirmError.message)
      setWorking(false)
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={working}
          >
            {working ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm">{description}</p>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
