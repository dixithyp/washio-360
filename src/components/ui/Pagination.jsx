import { ChevronLeft, ChevronRight } from 'lucide-react'

// Simple page switcher for lists. Hidden when everything fits on one page.
export default function Pagination({ page, pageCount, total, pageSize, onChange }) {
  if (pageCount <= 1) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row sm:px-6">
      <p className="text-sm text-slate-500">
        Showing <span className="font-semibold text-navy-900">{from}–{to}</span> of {total}
      </p>
      <div className="flex items-center gap-2">
        <button className="btn btn-secondary px-3 py-2" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <span className="text-sm text-slate-500 tabular-nums">
          {page} / {pageCount}
        </span>
        <button className="btn btn-secondary px-3 py-2" onClick={() => onChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
