import { useState, useEffect, useCallback, useRef } from "react"
import {
  CircleCheck,
  CircleAlert,
  Loader2,
  RotateCcw,
  Coins,
  Info,
  Lock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { coinSlotApi } from "@/lib/api.js"

const COIN_VALUES = [1, 5, 10, 20]

export function CoinInsertion({ onSuccess }) {
  const [status, setStatus] = useState({
    isActive: false,
    accepting: false,
    pulseCount: 0,
    coinBreakdown: { 1: 0, 5: 0, 10: 0, 20: 0 },
    totalDuration: 0,
    formattedDuration: "00:00:00",
    sessionId: null,
    // Multi-user lock fields
    lockedBy: null,
    lockExpiresAt: null,
    timeRemaining: 0,
    isLockedByCurrentClient: false,
    isLocked: false,
  })
  const [networkStatus, setNetworkStatus] = useState({
    state: "checking",
    clientIp: null,
    message: "",
  })
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [phase, setPhase] = useState("idle") // idle, waiting, inserting, finalizing, locked
  const [submitting, setSubmitting] = useState(false)
  const [showSessionStatus, setShowSessionStatus] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const pollIntervalRef = useRef(null)
  const countdownIntervalRef = useRef(null)
  const lastPulseCountRef = useRef(0)
  const lastLockStateRef = useRef(null)
  const mySessionRef = useRef(null)
  const handledResultRef = useRef(null)

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
      .toString()
      .padStart(2, "0")
    const mins = Math.floor((seconds % 3600) / 60)
      .toString()
      .padStart(2, "0")
    const secs = (seconds % 60).toString().padStart(2, "0")
    return `${hrs}:${mins}:${secs}`
  }

  const formatCountdown = (seconds) => {
    return seconds.toString().padStart(2, "0")
  }

  const fetchStatus = useCallback(async () => {
    try {
      const data = await coinSlotApi.getStatus()
      setStatus(data)
      return data
    } catch {
      return null
    }
  }, [])

  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) return
    pollIntervalRef.current = setInterval(() => {
      fetchStatus()
    }, 1000)
  }, [fetchStatus])

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const startCountdown = useCallback((expiresAt) => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
    }
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
      setCountdown(remaining)
      if (remaining <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
      }
    }
    updateCountdown()
    countdownIntervalRef.current = setInterval(updateCountdown, 1000)
  }, [])

  const handleStartSession = useCallback(async () => {
    setError("")
    setMessage("")
    setSubmitting(true)
    try {
      const data = await coinSlotApi.startSession()
      if (data.lockAcquired) {
        mySessionRef.current = data.sessionId ?? null
        // Update the lock status together with the phase. Otherwise the effect
        // below sees the old "no lock" status for one render and sends the
        // screen straight back to "Insert Coin".
        setStatus((previous) => ({
          ...previous,
          isActive: true,
          accepting: true,
          isLocked: true,
          isLockedByCurrentClient: true,
          lockExpiresAt: data.lockExpiresAt ?? previous.lockExpiresAt,
          timeRemaining: data.timeRemaining ?? previous.timeRemaining,
          sessionId: data.sessionId ?? previous.sessionId,
        }))
        setPhase("waiting")
        setMessage("Coin acceptor enabled. Insert coins within 30 seconds.")
        if (data.timeRemaining) {
          setCountdown(data.timeRemaining)
        }
        if (data.lockExpiresAt) {
          startCountdown(new Date(data.lockExpiresAt).getTime())
        }
        startPolling()
        fetchStatus()
      } else {
        // Locked by another user
        setPhase("locked")
        setError(data.message || "Another user is inserting coins")
        setTimeout(() => {
          setPhase("idle")
          setError("")
        }, 3000)
      }
    } catch (err) {
      setError(err.message)
      setPhase("idle")
    } finally {
      setSubmitting(false)
    }
  }, [startCountdown, startPolling, fetchStatus])

  const handleFinalize = useCallback(async () => {
    if (status.pulseCount === 0) {
      setError("No coins inserted. Please insert coins first.")
      return
    }
    setPhase("finalizing")
    setSubmitting(true)
    try {
      const data = await coinSlotApi.finalizeSession()
      handledResultRef.current = data.sessionId ?? true
      setMessage(
        data.totalPesos
          ? `₱${data.totalPesos} paid. ${data.formattedDuration} of Wi-Fi added.`
          : data.message || "Access granted!"
      )
      stopPolling()
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = null
      }
      if (onSuccess) onSuccess(data)
      // Show success for 3 seconds then reset
      setTimeout(() => {
        setPhase("idle")
        setMessage("")
      }, 3000)
    } catch (err) {
      setError(err.message)
      setPhase("inserting")
    } finally {
      setSubmitting(false)
    }
  }, [status.pulseCount, stopPolling, onSuccess])

  const handleCancel = useCallback(async () => {
    setSubmitting(true)
    try {
      await coinSlotApi.cancelSession()
      stopPolling()
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = null
      }
      setPhase("idle")
      setMessage("")
      setError("")
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }, [stopPolling])

  useEffect(() => {
    let active = true

    async function checkNetworkConnection() {
      try {
        const data = await coinSlotApi.checkIp()
        if (active) {
          setNetworkStatus({
            state: data.allowed ? "connected" : "disconnected",
            clientIp: data.clientIp,
            message: data.message,
          })
        }
      } catch {
        if (active) {
          setNetworkStatus({
            state: "error",
            clientIp: null,
            message: "Failed to check connection",
          })
        }
      }
    }

    checkNetworkConnection()
    return () => {
      active = false
    }
  }, [])

  // Handle lock status changes
  useEffect(() => {
    if (status.isLocked) {
      if (status.isLockedByCurrentClient) {
        if (status.pulseCount === 0) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- sync state update based on server status
          setPhase("waiting")
        } else {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- sync state update based on server status
          setPhase("inserting")
        }
        if (status.lockExpiresAt) {
          startCountdown(new Date(status.lockExpiresAt).getTime())
        }
        startPolling()
      } else {
        // Locked by another user
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sync state update based on server status
        setPhase("locked")
        stopPolling()
      }
    } else {
      // No lock
      if (phase !== "idle" && phase !== "finalizing") {
        stopPolling()
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
        const result = status.lastResult
        if (
          result &&
          result.sessionId === mySessionRef.current &&
          handledResultRef.current !== result.sessionId
        ) {
          // The 30 second timer finished the session for us: coins were saved.
          handledResultRef.current = result.sessionId
          setMessage(
            `₱${result.totalPesos} paid. ${result.formattedDuration} of Wi-Fi added.`
          )
          if (onSuccess) onSuccess(result)
        }
        setPhase("idle")
      }
    }
    lastLockStateRef.current = {
      isLocked: status.isLocked,
      isLockedByMe: status.isLockedByCurrentClient,
    }
  }, [
    status.isLocked,
    status.isLockedByCurrentClient,
    status.pulseCount,
    status.lockExpiresAt,
    status.lastResult,
    phase,
    startCountdown,
    startPolling,
    stopPolling,
    onSuccess,
  ])

  // Detect new coins inserted
  useEffect(() => {
    if (status.isActive && status.pulseCount > lastPulseCountRef.current) {
      const newCoins = status.pulseCount - lastPulseCountRef.current
      lastPulseCountRef.current = status.pulseCount
      setMessage(
        `Coin detected! +₱${newCoins} (total ₱${status.pulseCount}). Timer reset to 30s.`
      )
      setPhase("inserting")
    }
  }, [status.pulseCount, status.isActive])

  // Update lastPulseCountRef when session resets
  useEffect(() => {
    if (!status.isActive) {
      lastPulseCountRef.current = 0
    }
  }, [status.isActive])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling()
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
      }
    }
  }, [stopPolling])

  return (
    <div className="space-y-5">
      <header className="space-y-3 text-center">
        <div
          className="mx-auto flex size-14 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-foreground"
          aria-hidden="true"
        >
          <Coins className="size-7" />
        </div>
        <h2 className="text-xl font-semibold">Insert Coins</h2>
        <p className="text-sm text-muted-foreground">
          {phase === "waiting"
            ? `Waiting for coins... Insert ₱1, ₱5, ₱10, or ₱20 coins. (${formatCountdown(countdown)}s remaining)`
            : phase === "inserting"
              ? "Coins detected. Insert more or finalize to get access."
              : phase === "finalizing"
                ? "Finalizing session..."
                : phase === "locked"
                  ? "Another user is inserting coins. Please wait."
                  : "Press 'Insert Coin' to enable the coin acceptor."}
        </p>
      </header>

      <div
        className="space-y-1 rounded-lg border border-border bg-muted/30 p-3 text-sm"
        aria-busy={networkStatus.state === "checking"}
      >
        <p
          role={networkStatus.state === "error" ? "alert" : "status"}
          className="font-medium"
        >
          {networkStatus.state === "checking"
            ? "Checking network connection…"
            : networkStatus.state === "connected"
              ? "Connected to PisoWiFi"
              : networkStatus.state === "disconnected"
                ? "Wi-Fi Disconnected"
                : "Failed to check connection"}
        </p>
        <p className="text-muted-foreground">
          Current IP: {networkStatus.clientIp || "Unknown"}
        </p>
        {networkStatus.state === "disconnected" && networkStatus.message ? (
          <p className="text-muted-foreground">{networkStatus.message}</p>
        ) : null}
      </div>

      {/* Session Status Card - Collapsible */}
      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-medium">Session Status</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowSessionStatus(!showSessionStatus)}
            aria-label={
              showSessionStatus
                ? "Hide session details"
                : "Show session details"
            }
            aria-expanded={showSessionStatus}
          >
            <Info
              className={`size-4 transition-transform ${showSessionStatus ? "rotate-180" : ""}`}
            />
          </Button>
        </div>

        {showSessionStatus && (
          <div className="animate-slide-down space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">Session State</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                  status.isActive
                    ? status.accepting
                      ? "bg-green-100 text-green-800"
                      : "bg-yellow-100 text-yellow-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {status.isActive ? (
                  status.accepting ? (
                    <>
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
                      Accepting Coins
                    </>
                  ) : (
                    "Waiting for Coins"
                  )
                ) : (
                  "Idle"
                )}
              </span>
            </div>

            {status.isLocked && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Locked By</span>
                <span className="font-mono">
                  {status.isLockedByCurrentClient
                    ? "You (this device)"
                    : `Another user (${status.timeRemaining}s remaining)`}
                </span>
              </div>
            )}

            {status.isActive && (
              <>
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Coins Inserted</h3>
                  <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                    {COIN_VALUES.map((value) => {
                      const count = status.coinBreakdown[value] || 0
                      return (
                        <div
                          key={value}
                          className={`flex flex-col items-center gap-1 rounded-lg border p-3 ${
                            count > 0
                              ? "border-primary/50 bg-primary/5"
                              : "border-border bg-card"
                          }`}
                        >
                          <span className="text-lg font-medium">₱{value}</span>
                          <span
                            className={`text-2xl font-bold ${
                              count > 0
                                ? "text-primary"
                                : "text-muted-foreground"
                            }`}
                          >
                            ×{count}
                          </span>
                          {count > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {formatDuration(
                                (status.rates?.[value] ?? 0) * count
                              )}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/10 p-3">
                  <span className="font-medium">Total Access Time</span>
                  <span className="font-mono text-xl font-bold text-primary">
                    {status.formattedDuration}
                  </span>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {phase === "waiting" || phase === "inserting" ? (
        <div className="grid grid-cols-2 gap-3" aria-live="polite">
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground">Coins inserted</p>
            <p className="text-2xl font-bold">₱{status.pulseCount}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <p className="text-xs text-muted-foreground">Wi-Fi time</p>
            <p className="font-mono text-2xl font-bold">
              {status.formattedDuration}
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm"
          role="alert"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {message && !error ? (
        <div
          className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm"
          role="status"
        >
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{message}</p>
        </div>
      ) : null}

      {/* Action Buttons */}
      <div className="flex flex-col gap-3">
        {phase === "idle" ? (
          <Button
            className="h-12 w-full text-base"
            onClick={handleStartSession}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Starting...
              </>
            ) : (
              <>
                <Coins className="mr-2 size-4" />
                Insert Coin
              </>
            )}
          </Button>
        ) : phase === "waiting" || phase === "inserting" ? (
          <>
            <Button
              className={`h-12 w-full text-base ${
                countdown <= 5 && countdown > 0
                  ? "bg-destructive hover:bg-destructive/90"
                  : ""
              }`}
              onClick={handleFinalize}
              disabled={submitting || status.pulseCount === 0}
              aria-busy={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Finalizing...
                </>
              ) : (
                <>
                  <CircleCheck className="mr-2 size-4" />
                  DONE PAYING ({formatCountdown(countdown)}s)
                </>
              )}
            </Button>
            {status.pulseCount === 0 ? (
              <p className="text-center text-xs text-muted-foreground">
                Insert a coin and DONE PAYING will turn on.
              </p>
            ) : null}
            <Button
              variant="outline"
              className="h-10 w-full"
              onClick={handleCancel}
              disabled={submitting || status.pulseCount > 0}
            >
              <RotateCcw className="mr-2 size-4" />
              Cancel
            </Button>
          </>
        ) : phase === "finalizing" ? (
          <Button className="h-12 w-full text-base" disabled>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Finalizing...
          </Button>
        ) : phase === "locked" ? (
          <div className="space-y-3 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
            <div className="flex items-center gap-2 text-yellow-800">
              <Lock className="size-5" />
              <span className="font-medium">Session Locked</span>
            </div>
            <p className="text-sm text-yellow-700">
              Another user is currently inserting coins. Please wait{" "}
              {status.timeRemaining}s or try again later.
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                // Force refresh status
                fetchStatus()
              }}
              disabled={submitting}
            >
              <RotateCcw className="mr-2 size-4" />
              Refresh Status
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
