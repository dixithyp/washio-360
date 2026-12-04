import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import DropIcon from './DropIcon'

// Statistic card. variant="hero" is the navy highlight card.
// Pass `to` to make the whole card a link (e.g. to a filtered list).
export default function StatCard({ icon, label, value, hint, tone = 'blue', to, variant = 'default' }) {
  const hero = variant === 'hero'

  const content = (
    <>
      {hero && <div className="tread pointer-events-none absolute inset-0" />}
      {hero && (
        <div className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full bg-brand-500/20 blur-2xl" />
      )}
      <div className="relative flex items-start justify-between">
        <DropIcon icon={icon} tone={hero ? 'electric' : tone} />
        {to && (
          <ArrowUpRight
            className={`h-5 w-5 transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
              hero ? 'text-brand-200' : 'text-slate-300 group-hover:text-brand-500'
            }`}
          />
        )}
      </div>
      <p className={`relative mt-5 text-sm font-medium ${hero ? 'text-brand-100/80' : 'text-slate-500'}`}>{label}</p>
      <p className={`relative mt-1 font-display text-3xl font-bold tracking-tight ${hero ? 'text-white' : 'text-navy-900'}`}>
        {value}
      </p>
      {hint && <p className={`relative mt-1 text-xs ${hero ? 'text-brand-100/60' : 'text-slate-400'}`}>{hint}</p>}
    </>
  )

  const base = `group relative overflow-hidden rounded-2xl p-5 sm:p-6 ${
    hero ? 'bg-navy-900 shadow-lift' : 'card'
  }`

  if (to) {
    return (
      <Link to={to} className={`${base} block transition duration-200 hover:-translate-y-0.5 hover:shadow-lift`}>
        {content}
      </Link>
    )
  }
  return <div className={base}>{content}</div>
}
