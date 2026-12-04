// Washio 360 logo: a water drop inside a "360" orbit arc.
// Use dark={true} on navy backgrounds.
export function LogoMark({ size = 36, dark = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill={dark ? '#168BDF' : '#10243B'} />
      <path
        d="M20 8.5c-4.6 6.1-8 10.7-8 15.3a8 8 0 0 0 16 0c0-4.6-3.4-9.2-8-15.3z"
        fill={dark ? '#FFFFFF' : '#168BDF'}
      />
      <path
        d="M16.6 25.2a3.7 3.7 0 0 0 3.4 3.4"
        stroke={dark ? '#168BDF' : '#EAF4FC'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M6.5 21a13.5 13.5 0 0 0 27 0"
        stroke={dark ? '#FFFFFF' : '#EAF4FC'}
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function Logo({ dark = false, showTagline = false, size = 36 }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} dark={dark} />
      <div className="leading-tight">
        <p className={`font-display text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
          Washio <span className="text-brand-500">360</span>
        </p>
        {showTagline && (
          <p className={`text-[11px] font-medium tracking-wide ${dark ? 'text-brand-200/80' : 'text-slate-500'}`}>
            Scan. Wash. Shine.
          </p>
        )}
      </div>
    </div>
  )
}
