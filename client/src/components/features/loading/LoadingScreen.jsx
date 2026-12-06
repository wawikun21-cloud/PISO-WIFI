import { CubeLoader } from "./CubeLoader.jsx"

// Full-page loading state. role="status" makes screen readers announce the
// label politely, while the animated drawing itself stays silent.
export function LoadingScreen({ label = "Loading..." }) {
  return (
    <div
      className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-4 text-foreground"
      role="status"
      aria-live="polite"
    >
      <CubeLoader className="size-40 sm:size-52" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}
