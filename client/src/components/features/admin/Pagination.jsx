import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Pagination({ pagination, onPage, label, disabled }) {
  if (pagination.totalPages <= 1) return null
  return (
    <nav
      className="mt-4 flex items-center justify-center gap-3"
      aria-label={label}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onPage(pagination.page - 1)}
        disabled={disabled || pagination.page <= 1}
      >
        <ChevronLeft /> Previous
      </Button>
      <span className="text-sm text-muted-foreground" aria-live="polite">
        Page {pagination.page} of {pagination.totalPages}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onPage(pagination.page + 1)}
        disabled={disabled || pagination.page >= pagination.totalPages}
      >
        Next <ChevronRight />
      </Button>
    </nav>
  )
}
