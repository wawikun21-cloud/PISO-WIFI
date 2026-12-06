import { CircleAlert } from "lucide-react"

// Label + control + optional hint and error. The hint and error get stable ids
// ("<id>-hint", "<id>-error") so the control can point at them with
// aria-describedby and screen readers read them together with the label.
export function FormField({ id, label, hint, error, children }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p
          className="flex items-start gap-1.5 text-sm text-destructive"
          id={`${id}-error`}
          role="alert"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
