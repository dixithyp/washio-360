import DropIcon from './DropIcon'

// Friendly placeholder when a list has nothing to show.
export default function EmptyState({ icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <DropIcon icon={icon} tone="blue" size="lg" />
      <p className="mt-5 font-display text-base font-semibold text-navy-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
