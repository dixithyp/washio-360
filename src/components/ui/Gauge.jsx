// Speedometer-style gauge (automotive detail). value is 0–1.
export default function Gauge({ value = 0, label, caption }) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
  const r = 80
  const arc = Math.PI * r // length of the half circle
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const angle = Math.PI - (i / 10) * Math.PI
    const outer = r + 17
    const inner = i % 5 === 0 ? r + 10 : r + 13
    return {
      x1: 100 + inner * Math.cos(angle),
      y1: 100 - inner * Math.sin(angle),
      x2: 100 + outer * Math.cos(angle),
      y2: 100 - outer * Math.sin(angle),
      major: i % 5 === 0,
    }
  })
  // Needle tip
  const needleAngle = Math.PI - v * Math.PI
  const nx = 100 + (r - 18) * Math.cos(needleAngle)
  const ny = 100 - (r - 18) * Math.sin(needleAngle)

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 118" className="w-full max-w-[240px]" role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}>
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? '#94a3b8' : '#cbd5e1'}
            strokeWidth={t.major ? 2 : 1.5}
            strokeLinecap="round"
          />
        ))}
        <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="#EAF4FC" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M20 100a80 80 0 0 1 160 0"
          fill="none"
          stroke="#168BDF"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${arc * v} ${arc}`}
          style={{ transition: 'stroke-dasharray 600ms ease' }}
        />
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="#10243B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="100" cy="100" r="7" fill="#10243B" />
        <circle cx="100" cy="100" r="2.5" fill="#168BDF" />
      </svg>
      <p className="-mt-1 font-display text-3xl font-bold text-navy-900">{Math.round(v * 100)}%</p>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      {caption && <p className="mt-0.5 text-xs text-slate-400">{caption}</p>}
    </div>
  )
}
