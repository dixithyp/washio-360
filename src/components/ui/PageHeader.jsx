import Breadcrumbs from './Breadcrumbs'
import { usePageTitle } from '../../hooks/usePageTitle'

// Title row at the top of each dashboard page. Put buttons in `actions`.
// breadcrumbs: [{ label, to? }] — the last item is the current page.
export default function PageHeader({ eyebrow, title, subtitle, actions, breadcrumbs }) {
  usePageTitle(typeof title === 'string' ? title : '')
  return (
    <div className="mb-8">
      <Breadcrumbs items={breadcrumbs} />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="text-2xl font-bold break-words sm:text-[28px]">{title}</h1>
          <div className="lane mt-3" />
          {subtitle && <p className="mt-3 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}
