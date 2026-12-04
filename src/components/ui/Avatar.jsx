// Initials badge for a shop or person, e.g. "Sparkle Car Wash" -> "SC".
function initials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase() || '?'
}

const sizes = {
  sm: 'h-9 w-9 text-xs rounded-xl',
  md: 'h-11 w-11 text-sm rounded-xl',
  lg: 'h-16 w-16 text-xl rounded-2xl',
}

export default function Avatar({ name, size = 'md', dark = false }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-display font-bold ${sizes[size]} ${
        dark ? 'bg-navy-900 text-brand-300' : 'bg-brand-50 text-brand-700 ring-1 ring-brand-100'
      }`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
