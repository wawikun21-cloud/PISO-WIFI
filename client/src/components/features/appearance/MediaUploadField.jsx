import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CubeLoader } from "@/components/features/loading/CubeLoader.jsx"
import { uploadAppearanceMedia } from "./appearanceApi.js"
import { checkFileBeforeUpload } from "./appearanceRules.js"

// Choose a file, upload it right away, and show what was chosen. The file only
// becomes live once the administrator saves the form it belongs to.
export function MediaUploadField({ id, label, hint, rules, value, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const handleFileChange = async (event) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) {
      return
    }

    const problem = checkFileBeforeUpload(file, rules)
    if (problem) {
      setError(problem)
      input.value = ""
      return
    }

    setError("")
    setUploading(true)
    try {
      onChange(await uploadAppearanceMedia(file, rules.purpose))
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setUploading(false)
      // Clearing the input lets the same file be picked again later.
      input.value = ""
    }
  }

  const describedBy = [`${id}-hint`, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ")

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium" htmlFor={id}>
        {label}
      </label>

      <div className="flex items-center gap-3">
        <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-xs text-muted-foreground">
          {value?.kind === "video" ? (
            <video
              className="size-full object-cover"
              src={value.url}
              muted
              playsInline
              preload="metadata"
              aria-label={`${label} preview`}
            />
          ) : value ? (
            <img
              className="size-full object-cover"
              src={value.url}
              alt={`${label} preview`}
            />
          ) : (
            "No file"
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={id}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary file:px-3 file:text-sm file:font-medium file:text-primary-foreground disabled:opacity-60"
            type="file"
            accept={rules.accept}
            onChange={handleFileChange}
            disabled={uploading}
            aria-describedby={describedBy}
          />
          {value ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(null)}
              disabled={uploading}
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {uploading ? (
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <CubeLoader className="size-8" />
          Uploading...
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
        {hint}
      </p>
      {error ? (
        <p className="text-sm text-destructive" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
