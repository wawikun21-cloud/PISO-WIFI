import { useState } from "react"
import { Check, Copy, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CouponQRCode } from "./CouponQRCode.jsx"
import { Modal } from "./Modal.jsx"
import { buildCouponUrl } from "./couponFormat.js"

export function QrPreviewDialog({ code, title, onClose }) {
  const [dataUrl, setDataUrl] = useState("")
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  return (
    <Modal
      title={title}
      description="Scan with a phone camera, or copy the code to redeem."
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy code"}
          </Button>
          {dataUrl ? (
            <a
              href={dataUrl}
              download={`coupon-${code}.png`}
              className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              <Download className="size-4" />
              Download PNG
            </a>
          ) : null}
        </>
      }
    >
      <div className="flex flex-col items-center gap-3">
        <CouponQRCode
          couponCode={code}
          size={256}
          className="max-w-full"
          onReady={setDataUrl}
        />
        <p className="font-mono text-sm break-all">{code}</p>
        <p className="text-center text-xs break-all text-muted-foreground">
          {buildCouponUrl(code)}
        </p>
      </div>
    </Modal>
  )
}
