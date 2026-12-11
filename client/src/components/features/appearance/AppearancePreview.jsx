import { useState } from "react"
import { Wifi } from "lucide-react"
import { cn } from "@/lib/utils.js"
import { PageBackground } from "./PageBackground.jsx"
import { SegmentedControl } from "./SegmentedControl.jsx"
import { buildAccentVariables } from "./colorUtils.js"
import {
  DEFAULT_ADMIN_NAME,
  DEFAULT_CUSTOMER_NAME,
} from "./appearanceDefaults.js"

const DEVICE_OPTIONS = [
  { value: "desktop", label: "Desktop" },
  { value: "mobile", label: "Mobile" },
]

// A small stand-in for the real page that shows the unsaved choices: the
// background for the chosen device, overlay, accent color and light/dark mode.
export function AppearancePreview({ pageKey, draft, branding }) {
  const [device, setDevice] = useState("desktop")
  const isMobile = device === "mobile"

  // "system" keeps the current look. Light and dark force their own colors
  // inside the frame only.
  const modeClass =
    draft.themeMode === "dark"
      ? "dark"
      : draft.themeMode === "light"
        ? "light"
        : ""

  return (
    <section className="space-y-3" aria-labelledby="preview-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold" id="preview-heading">
          Preview
        </h2>
        <SegmentedControl
          legend="Preview device"
          hideLegend
          name={`${pageKey}-preview-device`}
          value={device}
          onChange={setDevice}
          options={DEVICE_OPTIONS}
        />
      </div>

      <div
        className={cn(
          "relative isolate mx-auto overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-sm",
          modeClass,
          isMobile ? "aspect-[9/17] w-44" : "aspect-[16/10] w-full"
        )}
        style={buildAccentVariables(draft.accentColor)}
        data-testid="appearance-preview"
        data-device={device}
      >
        <PageBackground settings={draft} viewport={device} contained />
        {pageKey === "customer" ? (
          <SampleCustomer branding={branding} compact={isMobile} />
        ) : (
          <SampleAdmin branding={branding} compact={isMobile} />
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        A simplified preview of unsaved changes. Videos play here even if your
        device is set to reduce motion.
      </p>
    </section>
  )
}

function Logo({ branding, className }) {
  return branding.logo ? (
    <img
      className={cn("object-contain", className)}
      src={branding.logo.url}
      alt=""
    />
  ) : (
    <Wifi className={className} aria-hidden="true" />
  )
}

function SampleCustomer({ branding, compact }) {
  return (
    <div className="relative flex size-full flex-col items-center justify-center gap-2 p-3">
      <div className="flex size-9 items-center justify-center overflow-hidden rounded-xl bg-primary/10 p-1.5">
        <Logo branding={branding} className="size-full" />
      </div>
      <p className="text-center text-sm font-semibold">
        {branding.siteName ?? DEFAULT_CUSTOMER_NAME}
      </p>
      <div
        className={cn(
          "w-full space-y-2 rounded-xl border border-border bg-card/90 p-3 text-card-foreground backdrop-blur-sm",
          compact ? "max-w-full" : "max-w-[15rem]"
        )}
      >
        <div className="h-2 w-16 rounded bg-muted-foreground/40" />
        <div className="h-6 rounded-md border border-input bg-background" />
        <div className="flex h-6 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
          Redeem Voucher
        </div>
      </div>
    </div>
  )
}

function SampleAdmin({ branding, compact }) {
  return (
    <div className="relative flex size-full flex-col">
      <div className="flex items-center gap-2 border-b border-border bg-background/80 px-3 py-2 backdrop-blur-sm">
        <Logo branding={branding} className="size-4" />
        <span className="truncate text-xs font-semibold">
          {branding.siteName ?? DEFAULT_ADMIN_NAME}
        </span>
      </div>
      <div className="m-3 flex-1 space-y-2 rounded-xl bg-background/85 p-3 backdrop-blur-sm">
        <div className="h-3 w-24 rounded bg-foreground/70" />
        {Array.from({ length: compact ? 3 : 4 }, (_, index) => (
          <div
            key={index}
            className="h-4 rounded bg-muted-foreground/25"
            style={{ width: `${95 - index * 12}%` }}
          />
        ))}
        <div className="flex h-6 w-24 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground">
          Generate
        </div>
      </div>
    </div>
  )
}
