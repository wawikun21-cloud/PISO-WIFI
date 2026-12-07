import { useState } from "react"
import { FormField } from "@/components/features/shared/FormField.jsx"
import { saveBranding } from "./appearanceApi.js"
import { DEFAULT_CUSTOMER_NAME } from "./appearanceDefaults.js"
import { LOGO_RULES } from "./appearanceRules.js"
import { MediaUploadField } from "./MediaUploadField.jsx"
import { SaveBar } from "./SaveBar.jsx"
import { useAppearance } from "./useAppearance.js"

const NAME_FIELD_ID = "branding-name"

// Name and logo, shared by the Customer page and the admin area.
export function BrandingSection() {
  const { branding: saved, setAppearance } = useAppearance()
  const [siteName, setSiteName] = useState(saved.siteName ?? "")
  const [logo, setLogo] = useState(saved.logo)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const cleanName = siteName.trim()
  const dirty =
    (cleanName || null) !== saved.siteName ||
    (logo?.id ?? null) !== (saved.logo?.id ?? null)

  const handleSave = async () => {
    if (/[<>]/.test(cleanName)) {
      setError("The name cannot contain < or >.")
      return
    }
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const data = await saveBranding({
        siteName: cleanName || null,
        logoMediaId: logo?.id ?? null,
      })
      setAppearance(data)
      setLogo(data.branding.logo)
      setMessage("Branding saved.")
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDiscard = () => {
    setSiteName(saved.siteName ?? "")
    setLogo(saved.logo)
    setError("")
    setMessage("")
  }

  return (
    <section
      className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
      aria-labelledby="branding-heading"
    >
      <div>
        <h2 className="text-xl font-semibold" id="branding-heading">
          Branding
        </h2>
        <p className="text-sm text-muted-foreground">
          The name and logo appear on the Customer page, in the admin header and
          in the browser tab.
        </p>
      </div>

      <FormField
        id={NAME_FIELD_ID}
        label="Name"
        hint={`Up to 60 characters. Leave empty to use "${DEFAULT_CUSTOMER_NAME}".`}
      >
        <input
          id={NAME_FIELD_ID}
          className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          value={siteName}
          onChange={(event) => setSiteName(event.target.value)}
          placeholder={DEFAULT_CUSTOMER_NAME}
          maxLength={60}
          autoComplete="off"
          aria-describedby={`${NAME_FIELD_ID}-hint`}
        />
      </FormField>

      <MediaUploadField
        id="branding-logo"
        label="Logo"
        hint={`${LOGO_RULES.description}. A square image works best.`}
        rules={LOGO_RULES}
        value={logo}
        onChange={setLogo}
      />

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        error={error}
        onSave={handleSave}
        onDiscard={handleDiscard}
        saveLabel="Save branding"
      />
    </section>
  )
}
