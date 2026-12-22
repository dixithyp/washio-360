import { useContext } from 'react'
import { createPortal } from 'react-dom'
import Breadcrumbs from './Breadcrumbs'
import { usePageTitle } from '../../hooks/usePageTitle'
import { HeaderSlotsContext } from '../layout/headerSlots'

// Page title + main buttons.
// Inside a dashboard (desktop), they are shown in the top bar; on phones and tablets
// they stay at the top of the page. Breadcrumbs always stay on the page.
// (`eyebrow` and `subtitle` are accepted for older pages but no longer shown.)
// breadcrumbs: [{ label, to? }] — the last item is the current page.
export default function PageHeader({ title, actions, breadcrumbs }) {
  usePageTitle(typeof title === 'string' ? title : '')
  const slots = useContext(HeaderSlotsContext)

  return (
    <>
      {/* Desktop: into the top bar */}
      {slots?.title &&
        createPortal(
          <h1 className="truncate text-lg font-bold xl:text-xl" title={typeof title === 'string' ? title : undefined}>
            {title}
          </h1>,
          slots.title,
        )}
      {slots?.actions && actions && createPortal(actions, slots.actions)}

      {/* On the page (always outside a dashboard; below desktop size inside one) */}
      <Breadcrumbs items={breadcrumbs} className="mb-4" />
      <div className={`mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${slots ? 'lg:hidden' : ''}`}>
        <h1 className="min-w-0 text-xl font-bold break-words sm:text-2xl">{title}</h1>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </>
  )
}
