import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

// items: [{ label, to? }] — the last item is the current page (no link).
export default function Breadcrumbs({ items, className = 'mb-4' }) {
  if (!items?.length) return null
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        {items.map((b, i) => {
          const last = i === items.length - 1
          return (
            <Fragment key={`${b.label}-${i}`}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />}
              <li className="min-w-0">
                {b.to && !last ? (
                  <Link to={b.to} className="transition hover:text-brand-600">{b.label}</Link>
                ) : (
                  <span className={`block max-w-[14rem] truncate sm:max-w-xs ${last ? 'font-medium text-navy-800' : ''}`} aria-current={last ? 'page' : undefined}>
                    {b.label}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
