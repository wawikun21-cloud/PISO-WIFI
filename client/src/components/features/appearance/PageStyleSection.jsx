import { useState } from "react"
import { savePageAppearance, toPagePayload } from "./appearanceApi.js"
import { AppearancePreview } from "./AppearancePreview.jsx"
import { BackgroundFields } from "./BackgroundFields.jsx"
import { SaveBar } from "./SaveBar.jsx"
import { ThemeFields } from "./ThemeFields.jsx"
import { useAppearance } from "./useAppearance.js"

// Background + theme for one page (Customer or Admin), with a live preview.
// The unsaved draft is owned by the parent so it survives switching pages.
export function PageStyleSection({ pageKey, draft, onDraftChange, onDiscard }) {
  const { appearance, branding, setAppearance } = useAppearance()
  const saved = appearance.pages[pageKey]
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  // Changing this remounts the theme fields so their text boxes reset too.
  const [resetCount, setResetCount] = useState(0)

  const dirty =
    JSON.stringify(toPagePayload(draft)) !==
    JSON.stringify(toPagePayload(saved))

  const handleSave = async () => {
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const data = await savePageAppearance(pageKey, draft)
      setAppearance(data)
      onDraftChange(data.pages[pageKey])
      setMessage(
        `${pageKey === "customer" ? "Customer page" : "Admin pages"} saved.`
      )
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDiscard = () => {
    onDiscard()
    setResetCount((count) => count + 1)
    setError("")
    setMessage("")
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-6">
        <BackgroundFields
          pageKey={pageKey}
          draft={draft}
          onChange={onDraftChange}
        />
        <ThemeFields
          key={`${pageKey}-${resetCount}`}
          pageKey={pageKey}
          draft={draft}
          onChange={onDraftChange}
        />
      </div>
      <div className="space-y-6 lg:sticky lg:top-4 lg:self-start">
        <AppearancePreview
          pageKey={pageKey}
          draft={draft}
          branding={branding}
        />
        <SaveBar
          dirty={dirty}
          saving={saving}
          message={message}
          error={error}
          onSave={handleSave}
          onDiscard={handleDiscard}
          saveLabel={`Save ${pageKey === "customer" ? "Customer page" : "Admin pages"}`}
        />
      </div>
    </div>
  )
}
