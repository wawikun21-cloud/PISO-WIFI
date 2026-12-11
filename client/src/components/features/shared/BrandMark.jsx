import { useAppearance } from "@/components/features/appearance/useAppearance.js"
import { DEFAULT_ADMIN_NAME } from "@/components/features/appearance/appearanceDefaults.js"

// Logo and site name chosen on the Appearance page, with the shield icon as
// the fallback.
export function BrandMark({ showName = true }) {
  const { branding } = useAppearance()
  return (
    <div className="flex min-w-0 items-center gap-3">
      {branding?.logo?.url ? (
        <img
          src={branding.logo.url}
          alt=""
          className="size-9 shrink-0 rounded-xl object-contain"
        />
      ) : (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <svg
            className="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
      )}
      {showName ? (
        <span className="truncate text-base font-semibold">
          {branding?.siteName ?? DEFAULT_ADMIN_NAME}
        </span>
      ) : null}
    </div>
  )
}
