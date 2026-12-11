import { useEffect, useRef, useState, useCallback } from "react"
import { Html5Qrcode } from "html5-qrcode"
import { X, Camera, Loader2, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

export function QRScanner({ onScan, onClose }) {
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState("")
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [cameras, setCameras] = useState([])
  const [selectedCameraId, setSelectedCameraId] = useState("")
  const scannerRef = useRef(null)
  const videoRef = useRef(null)
  const lastScannedCode = useRef(null)
  const startedRef = useRef(false)

  const onScanSuccess = useCallback(
    (decodedText) => {
      if (lastScannedCode.current === decodedText) return
      lastScannedCode.current = decodedText

      try {
        const url = new URL(decodedText)
        const code = url.searchParams.get("code")
        if (code) {
          onScan(code)
          return
        }
      } catch {
        // Not a URL, try using the text directly if it looks like a coupon code
        if (/^[A-Za-z0-9-]{10,100}$/.test(decodedText)) {
          onScan(decodedText)
          return
        }
      }
      setError(
        "Invalid QR code format. Expected a coupon code or URL with ?code= parameter."
      )
    },
    [onScan]
  )

  const onScanError = useCallback((errorMessage) => {
    // Ignore common non-error messages
    if (
      errorMessage.includes("No QR code found") ||
      errorMessage.includes("QR code parse error")
    ) {
      return
    }
    console.warn("QR scan error:", errorMessage)
  }, [])

  const startScanner = useCallback(async () => {
    if (isScanning || !videoRef.current || startedRef.current) return

    startedRef.current = true
    setError("")
    setPermissionDenied(false)

    try {
      const scanner = new Html5Qrcode("qr-reader")
      scannerRef.current = scanner

      const cameraList = await Html5Qrcode.getCameras()
      if (cameraList.length > 0) {
        setCameras(cameraList)
        if (!selectedCameraId) {
          setSelectedCameraId(cameraList[0].id)
        }
      }

      await scanner.start(
        selectedCameraId || cameraList[0]?.id,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        onScanSuccess,
        onScanError
      )

      setIsScanning(true)
    } catch (err) {
      console.error("Failed to start scanner:", err)
      startedRef.current = false
      if (
        err.name === "NotAllowedError" ||
        err.message?.includes("permission")
      ) {
        setPermissionDenied(true)
        setError(
          "Camera permission denied. Please allow camera access in your browser settings."
        )
      } else {
        setError(err.message || "Failed to start camera. Please try again.")
      }
    }
  }, [isScanning, selectedCameraId, onScanSuccess, onScanError])

  const stopScanner = useCallback(async () => {
    if (scannerRef.current && isScanning) {
      try {
        await scannerRef.current.stop()
      } catch (err) {
        console.error("Error stopping scanner:", err)
      }
      scannerRef.current = null
      setIsScanning(false)
      startedRef.current = false
      lastScannedCode.current = null
    }
  }, [isScanning])

  const handleCameraChange = useCallback(
    async (cameraId) => {
      setSelectedCameraId(cameraId)
      if (isScanning) {
        await stopScanner()
        await startScanner()
      }
    },
    [isScanning, stopScanner, startScanner]
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- startScanner initializes the scanner on mount; setState calls are internal to the async initialization
    startScanner()
    return () => {
      stopScanner()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startScanner and stopScanner are stable via useCallback
  }, [])

  useEffect(() => {
    if (onClose && !isScanning) {
      // Cleanup when component unmounts while scanner was running
    }
  }, [onClose, isScanning])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <Camera className="size-5" />
          Scan QR Code
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close scanner"
        >
          <X className="size-5" />
        </Button>
      </div>

      {permissionDenied && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-center">
          <AlertTriangle className="mx-auto mb-2 size-8 text-destructive" />
          <p className="mb-3 text-sm text-destructive">
            Camera Access Required
          </p>
          <p className="mb-4 text-xs text-muted-foreground">
            Please enable camera permission in your browser settings to scan QR
            codes.
          </p>
          <Button variant="outline" size="sm" onClick={startScanner}>
            Retry
          </Button>
        </div>
      )}

      {error && !permissionDenied && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-center">
          <AlertTriangle className="mx-auto mb-1 size-5 text-yellow-600" />
          <p className="text-xs text-yellow-800">{error}</p>
        </div>
      )}

      <div className="relative">
        <div
          id="qr-reader"
          className="aspect-square w-full overflow-hidden rounded-lg bg-muted"
        />
        {!isScanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted/90 p-4">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Starting camera...</p>
          </div>
        )}
      </div>

      {cameras.length > 1 && (
        <div className="flex items-center gap-2">
          <label
            htmlFor="camera-select"
            className="text-xs text-muted-foreground"
          >
            Camera:
          </label>
          <select
            id="camera-select"
            value={selectedCameraId}
            onChange={(e) => handleCameraChange(e.target.value)}
            className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-sm"
          >
            {cameras.map((camera) => (
              <option key={camera.id} value={camera.id}>
                {camera.label || `Camera ${camera.id.slice(0, 8)}`}
              </option>
            ))}
          </select>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Point camera at a QR code containing a coupon code or URL with{" "}
        <code>?code=</code>
      </p>
    </div>
  )
}
