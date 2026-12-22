// Helpers for filtering customers by date and by vehicle area (RTO).

// ---------- Vehicle area ----------
const STATES = {
  AN: 'Andaman & Nicobar', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CG: 'Chhattisgarh', CH: 'Chandigarh', DD: 'Dadra & Nagar Haveli and Daman & Diu', DN: 'Dadra & Nagar Haveli',
  DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana', JH: 'Jharkhand',
  JK: 'Jammu & Kashmir', KA: 'Karnataka', KL: 'Kerala', LA: 'Ladakh', LD: 'Lakshadweep', MH: 'Maharashtra',
  ML: 'Meghalaya', MN: 'Manipur', MP: 'Madhya Pradesh', MZ: 'Mizoram', NL: 'Nagaland', OD: 'Odisha',
  OR: 'Odisha', PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu',
  TR: 'Tripura', TS: 'Telangana', TG: 'Telangana', UK: 'Uttarakhand', UA: 'Uttarakhand', UP: 'Uttar Pradesh',
  WB: 'West Bengal',
}

// "KA01AB1234" -> { stateCode: 'KA', state: 'Karnataka', rto: 'KA01', label: 'KA 01' }
// "22BH1234AA" -> Bharat series
export function getVehicleArea(vehicleNumber = '') {
  if (/^\d{2}BH/.test(vehicleNumber)) {
    return { stateCode: 'BH', state: 'Bharat series (BH)', rto: 'BH', label: 'BH' }
  }
  const match = vehicleNumber.match(/^([A-Z]{2})(\d{1,2})/)
  if (match && STATES[match[1]]) {
    const num = match[2].padStart(2, '0')
    return { stateCode: match[1], state: STATES[match[1]], rto: match[1] + num, label: `${match[1]} ${num}` }
  }
  return { stateCode: 'OTHER', state: 'Other / unknown', rto: 'OTHER', label: 'Other' }
}

// Builds the area dropdown from the customers we actually have, with counts.
// Returns [{ stateCode, state, count, rtos: [{ rto, label, count }] }]
export function buildAreaOptions(customers) {
  const states = {}
  for (const c of customers) {
    const a = getVehicleArea(c.vehicleNumber)
    states[a.stateCode] ??= { stateCode: a.stateCode, state: a.state, count: 0, rtos: {} }
    states[a.stateCode].count++
    states[a.stateCode].rtos[a.rto] ??= { rto: a.rto, label: a.label, count: 0 }
    states[a.stateCode].rtos[a.rto].count++
  }
  return Object.values(states)
    .sort((x, y) => x.state.localeCompare(y.state))
    .map((s) => ({ ...s, rtos: Object.values(s.rtos).sort((x, y) => x.rto.localeCompare(y.rto)) }))
}

// area filter value: 'all' | 'state:KA' | 'rto:KA01'
export function matchesArea(customer, areaFilter) {
  if (areaFilter === 'all') return true
  const a = getVehicleArea(customer.vehicleNumber)
  const [kind, code] = areaFilter.split(':')
  return kind === 'state' ? a.stateCode === code : a.rto === code
}

// ---------- Date ----------
export const DATE_PRESETS = [
  { value: 'all', label: 'All dates' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7days', label: 'Last 7 days' },
  { value: '30days', label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom range…' },
]

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// "2026-11-27" (from a date input) -> local midnight of that day
function parseInputDate(value) {
  if (!value) return null
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Returns [from, to): from is included, to is excluded. null = no limit.
export function getDateRange(preset, customFrom, customTo) {
  const today = startOfToday()
  switch (preset) {
    case 'today': return [today, null]
    case 'yesterday': return [addDays(today, -1), today]
    case '7days': return [addDays(today, -6), null]
    case '30days': return [addDays(today, -29), null]
    case 'month': return [new Date(today.getFullYear(), today.getMonth(), 1), null]
    case 'custom': {
      const to = parseInputDate(customTo)
      return [parseInputDate(customFrom), to ? addDays(to, 1) : null]
    }
    default: return [null, null]
  }
}

export function makeDateMatcher(preset, customFrom, customTo) {
  if (preset === 'all') return () => true
  const [from, to] = getDateRange(preset, customFrom, customTo)
  return (customer) => {
    const date = customer.createdAt?.toDate?.()
    if (!date) return false
    if (from && date < from) return false
    if (to && date >= to) return false
    return true
  }
}

// Every state code for the server-side "vehicle area" filter, sorted by state name.
// Each option matches vehicle numbers that START with the code (e.g. "KA" → KA-19-AB-1234).
export const STATE_OPTIONS = Object.entries(STATES)
  .map(([code, name]) => ({ code, label: `${name} (${code})` }))
  .sort((a, b) => a.label.localeCompare(b.label))
