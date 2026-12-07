import { Button } from "@/components/ui/button"
import { CubeLoader } from "@/components/features/loading/CubeLoader.jsx"

// Save / discard buttons plus the result of the last save.
export function SaveBar({
  dirty,
  saving,
  message,
  error,
  onSave,
  onDiscard,
  saveLabel = "Save changes",
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          className="h-11 min-w-36"
          onClick={onSave}
          disabled={!dirty || saving}
          aria-busy={saving}
        >
          {saving ? (
            <>
              <CubeLoader
                className="size-7"
                tone="onPrimary"
                strokeWidth={0.2}
              />
              Saving...
            </>
          ) : (
            saveLabel
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={onDiscard}
          disabled={!dirty || saving}
        >
          Discard changes
        </Button>
        {dirty && !saving ? (
          <span className="text-sm text-muted-foreground">Unsaved changes</span>
        ) : null}
      </div>
      {message ? (
        <p className="text-sm" role="status">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
