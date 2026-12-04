// Date ranges for the analytics pages (shared by the page that fetches data and the charts).
export const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '12 months' },
  { value: 'all', label: 'All time' },
]

export const DEFAULT_RANGE = '30'

export function normalizeRange(value) {
  return RANGES.some((r) => r.value === value) ? value : DEFAULT_RANGE
}

// First day whose customers must be downloaded for a range: the range itself plus the
// previous period of the same length (for the "+12% vs previous" trend). null = everything.
export function fetchStartFor(range, now = new Date()) {
  if (range === 'all') return null
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - (2 * Number(range) - 1))
  return d
}
