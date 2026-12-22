// Checks for customer details, shared by the QR registration page, the shop owner's
// "Add customer" page and the Edit customer page. Each check returns a message a customer
// can understand, or '' when the value is fine.
import { normalizeVehicleNumber } from './helpers'

// ---------- Name ----------
// Letters in any language, spaces, and . ' - (e.g. "K. Ravi", "D'Souza", "Anne-Marie"). No numbers.
const NAME_ALLOWED = /^[\p{L}\p{M}\s.'-]+$/u

// While typing: drop numbers and symbols straight away. Returns { value, removed }.
export function cleanNameInput(raw) {
  const value = raw.replace(/[^\p{L}\p{M}\s.'-]/gu, '').replace(/\s{2,}/g, ' ').replace(/^\s+/, '')
  return { value, removed: value !== raw.replace(/\s{2,}/g, ' ').replace(/^\s+/, '') }
}

export function nameError(name) {
  const v = name.trim()
  if (!v) return 'Please enter the full name.'
  if (/\d/.test(v)) return 'A name cannot contain numbers.'
  if (!NAME_ALLOWED.test(v)) return 'Use letters only (spaces, dots, apostrophes and hyphens are fine).'
  if ((v.match(/\p{L}/gu) || []).length < 2) return 'The name is too short.'
  if (v.length > 60) return 'The name is too long (60 characters at most).'
  return ''
}

// ---------- Mobile ----------
export function mobileError(mobile) {
  const v = mobile.trim()
  if (!v) return 'Please enter the mobile number.'
  if (!/^\d+$/.test(v)) return 'Use digits only.'
  if (v.length !== 10) return `A mobile number has 10 digits (${v.length} entered).`
  if (!/^[6-9]/.test(v)) return 'Indian mobile numbers start with 6, 7, 8 or 9.'
  return ''
}

// ---------- Vehicle number ----------
// Standard Indian plate:  KA-19-AB-1234 (state, RTO 1–2 digits, 0–3 letters, 4 digits)
// Bharat (BH) series:     22-BH-1234-AB
const STANDARD_PLATE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/
const BH_PLATE = /^\d{2}BH\d{4}[A-Z]{1,2}$/

export const VEHICLE_EXAMPLE = 'KA-19-AB-1234'

export function vehicleError(vehicleNumber) {
  const n = normalizeVehicleNumber(vehicleNumber)
  if (!n || n === 'KA19') return 'Please enter the vehicle registration number.'
  if (STANDARD_PLATE.test(n) || BH_PLATE.test(n)) return ''
  if (/^\d{2}BH/.test(n)) return 'A BH-series number looks like 22-BH-1234-AB.'
  if (!/^[A-Z]{2}/.test(n)) return 'Start with the 2-letter state code, e.g. KA.'
  if (!/^[A-Z]{2}\d/.test(n)) return 'After the state code comes the RTO number, e.g. KA-19.'
  if (!/\d{4}$/.test(n)) return 'The number must end with 4 digits, e.g. KA-19-AB-1234.'
  return `Please check the number. It should look like ${VEHICLE_EXAMPLE}.`
}

// The grey "watermark" that shows the rest of the example while typing.
// Typed "KA-19-" → shows "AB-1234" after it. Hidden once the typing stops matching the example's shape.
export function vehicleWatermark(value) {
  const ex = VEHICLE_EXAMPLE
  if (value.length >= ex.length) return ''
  for (let i = 0; i < value.length; i++) {
    const a = value[i]
    const b = ex[i]
    const sameKind = (/[A-Z]/i.test(a) && /[A-Z]/.test(b)) || (/\d/.test(a) && /\d/.test(b)) || (a === '-' && b === '-')
    if (!sameKind) return ''
  }
  return ex.slice(value.length)
}

// ---------- Whole form ----------
// Returns { fullName, mobile, vehicleNumber, vehicleType } messages ('' = fine).
export function customerErrors(form) {
  return {
    fullName: nameError(form.fullName),
    mobile: mobileError(form.mobile),
    vehicleNumber: vehicleError(form.vehicleNumber),
    vehicleType: ['Car', 'Bike'].includes(form.vehicleType) ? '' : 'Please choose Car or Bike.',
  }
}

export function hasErrors(errors) {
  return Object.values(errors).some(Boolean)
}
