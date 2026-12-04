// Pill-style toggle group, e.g. All / Active / Inactive.
export default function SegmentedControl({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl bg-surface p-1 ring-1 ring-line">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(o.value)}
            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition duration-200 ${
              selected ? 'bg-white text-navy-900 shadow-soft' : 'text-slate-500 hover:text-navy-800'
            }`}
          >
            {o.label}
            {o.count != null && (
              <span className={`ml-1.5 text-xs ${selected ? 'text-brand-600' : 'text-slate-400'}`}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
