import { useState } from "react"
import { AppLayout } from "@/components/features/shared/AppLayout.jsx"
import { LoadingScreen } from "@/components/features/loading/LoadingScreen.jsx"
import { BrandingSection } from "./BrandingSection.jsx"
import { PageStyleSection } from "./PageStyleSection.jsx"
import { SegmentedControl } from "./SegmentedControl.jsx"
import { useAppearance } from "./useAppearance.js"

const PAGE_OPTIONS = [
  { value: "customer", label: "Customer page" },
  { value: "admin", label: "Admin pages" },
]

export function AdminAppearancePage() {
  const { loaded } = useAppearance()
  if (!loaded) {
    return <LoadingScreen label="Loading appearance..." />
  }
  return <AppearanceEditor />
}

// Rendered only after the saved settings have loaded, so the drafts start from
// the real values.
function AppearanceEditor() {
  const { appearance } = useAppearance()
  const [pageKey, setPageKey] = useState("customer")
  const [drafts, setDrafts] = useState(() => ({
    customer: appearance.pages.customer,
    admin: appearance.pages.admin,
  }))

  const changeDraft = (key, patch) =>
    setDrafts((current) => ({
      ...current,
      [key]: { ...current[key], ...patch },
    }))

  return (
    <AppLayout title="Appearance">
      <div className="space-y-10">
        <BrandingSection />

        <section className="space-y-5" aria-labelledby="page-style-heading">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold" id="page-style-heading">
              Page style
            </h2>
            <p className="text-sm text-muted-foreground">
              Background and theme are set separately for the Customer page and
              the admin pages (dashboard and login).
            </p>
            <SegmentedControl
              legend="Page to style"
              hideLegend
              name="page-to-style"
              value={pageKey}
              onChange={setPageKey}
              options={PAGE_OPTIONS}
            />
          </div>

          <PageStyleSection
            key={pageKey}
            pageKey={pageKey}
            draft={drafts[pageKey]}
            onDraftChange={(patch) => changeDraft(pageKey, patch)}
            onDiscard={() =>
              setDrafts((current) => ({
                ...current,
                [pageKey]: appearance.pages[pageKey],
              }))
            }
          />
        </section>
      </div>
    </AppLayout>
  )
}
