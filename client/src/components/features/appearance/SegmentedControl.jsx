import { cn } from "@/lib/utils.js"

// A row of mutually exclusive choices. Built on real radio inputs, so the
// keyboard (arrow keys) and screen readers work without extra code.
export function SegmentedControl({
  legend,
  name,
  value,
  onChange,
  options,
  hideLegend = false,
}) {
  return (
    <fieldset className="min-w-0">
      <legend
        className={cn("mb-2 text-sm font-medium", hideLegend && "sr-only")}
      >
        {legend}
      </legend>
      <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-border bg-muted p-1">
        {options.map((option) => (
          <label key={option.value} className="relative">
            <input
              className="peer sr-only"
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="flex min-h-10 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-muted-foreground peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
