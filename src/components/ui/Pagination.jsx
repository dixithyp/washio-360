import { ChevronDown } from 'lucide-react'

// "View more" for lists (no page numbers, no Previous/Next).
// page = how many batches are shown; pressing View more shows the next batch below.
// Hidden once everything is shown.
export default function Pagination({ page, total, pageSize, onChange }) {
  const shown = Math.min(page * pageSize, total)
  if (shown >= total) return null
  return (
    <div className="flex justify-center border-t border-line px-4 py-4">
      <button type="button" className="btn btn-secondary min-w-[12rem]" onClick={() => onChange(page + 1)}>
        <ChevronDown className="h-4 w-4" /> View more
      </button>
    </div>
  )
}
