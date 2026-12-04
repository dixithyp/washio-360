// An icon inside a water-drop shape — Washio 360's signature icon holder.
const tones = {
  blue: 'bg-brand-50 text-brand-600',
  navy: 'bg-navy-900 text-brand-300',
  electric: 'bg-brand-500 text-white',
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  slate: 'bg-slate-100 text-slate-500',
  glass: 'bg-white/10 text-brand-200',
}

const sizes = {
  sm: { box: 'h-9 w-9', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11', icon: 'h-5 w-5' },
  lg: { box: 'h-14 w-14', icon: 'h-6 w-6' },
}

export default function DropIcon({ icon: Icon, tone = 'blue', size = 'md' }) {
  const s = sizes[size]
  return (
    <span className={`drop ${s.box} ${tones[tone]}`}>
      <Icon className={`drop-inner ${s.icon}`} strokeWidth={2} />
    </span>
  )
}
