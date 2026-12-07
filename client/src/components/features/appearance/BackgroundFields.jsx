import { BACKGROUND_RULES } from "./appearanceRules.js"
import { MediaUploadField } from "./MediaUploadField.jsx"

export function BackgroundFields({ pageKey, draft, onChange }) {
  return (
    <section
      className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
      aria-labelledby="background-heading"
    >
      <div>
        <h2 className="text-xl font-semibold" id="background-heading">
          Background
        </h2>
        <p className="text-sm text-muted-foreground">
          Pick a different file for large screens and for phones. If you add
          only one, it is used on every screen.
        </p>
      </div>

      <MediaUploadField
        key={`${pageKey}-desktop`}
        id={`${pageKey}-background-desktop`}
        label="Desktop background"
        hint={`Used on screens 768 px wide and up. ${BACKGROUND_RULES.description}.`}
        rules={BACKGROUND_RULES}
        value={draft.backgroundDesktop}
        onChange={(media) => onChange({ backgroundDesktop: media })}
      />
      <MediaUploadField
        key={`${pageKey}-mobile`}
        id={`${pageKey}-background-mobile`}
        label="Mobile background"
        hint="Used on phones. A tall image or short video fits best."
        rules={BACKGROUND_RULES}
        value={draft.backgroundMobile}
        onChange={(media) => onChange({ backgroundMobile: media })}
      />

      <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
        Visitors on the hotspot load these files over Wi-Fi before they are
        online. Keep videos short and small. People with data-saver or reduced
        motion turned on will not see videos or animated GIFs.
      </p>
    </section>
  )
}
