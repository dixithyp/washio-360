// Small helper functions used across the app.
import { getMainSiteUrl } from './site'

// Public link that a shop's QR code opens (always on the main site).
export function getRegistrationUrl(shopId) {
  return `${getMainSiteUrl()}/register/${shopId}`
}

// "KA 01 ab-1234" -> "KA01AB1234" (same format everywhere, so search works)
export function normalizeVehicleNumber(value) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

// "  ravi   kumar " -> "Ravi Kumar": tidy spaces and a capital first letter for every word.
// Customers are saved and searched in this form, because Firestore search is case-sensitive.
export function formatName(name) {
  return name.trim().replace(/\s+/g, ' ').replace(/(^|[\s.'-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())
}

// Date -> "2026-11-27" in the person's own time zone (toISOString would give the UTC day,
// which is still "yesterday" in India until 5:30 am)
export function localDateString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// A complete Indian registration number:
//   standard KA-19-AB-1234 (state, 1–2 digit RTO, 0–3 letters, 4 digits) or Bharat series 22-BH-1234-AB.
// (customerValidation.js gives the matching step-by-step messages.)
export function isValidVehicleNumber(value) {
  const normalized = normalizeVehicleNumber(value)
  return /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(normalized) || /^\d{2}BH\d{4}[A-Z]{1,2}$/.test(normalized)
}

// WhatsApp chat link for a mobile number; 10-digit Indian numbers get the +91 country code
export function whatsAppUrl(mobile) {
  const digits = String(mobile || '').replace(/\D/g, '')
  if (!digits) return null
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
}

// Firestore Timestamp -> "Today", "Yesterday", or "27 Nov 2026" for older dates
export function formatDay(timestamp) {
  const date = timestamp?.toDate?.()
  if (!date) return '—'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  const diff = Math.round((today - day) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return formatDate(timestamp)
}

// 1 → "1st", 2 → "2nd", 3 → "3rd", 4 → "4th", 11 → "11th", 22 → "22nd"
export function ordinal(n) {
  const v = n % 100
  const suffix = v >= 11 && v <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'
  return `${n}${suffix}`
}

export function formatVehicleNumber(value) {
  const normalized = normalizeVehicleNumber(value)
  const match = normalized.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/)
  if (match) return `${match[1]}-${match[2]}-${match[3]}-${match[4]}`

  const prefix = normalized.match(/^([A-Z]{2})(\d{1,2})(.*)$/)
  if (prefix) return `${prefix[1]}-${prefix[2]}${prefix[3] ? `-${prefix[3]}` : ''}`
  return normalized
}

export function formatVehicleNumberInput(value, selectionStart) {
  const formatted = formatVehicleNumber(value)
  const keepTrailingHyphen = value.endsWith('-') && formatted.length > 0
  const nextValue = keepTrailingHyphen && !formatted.endsWith('-') ? `${formatted}-` : formatted
  const charactersBeforeCursor = normalizeVehicleNumber(value.slice(0, selectionStart)).length
  let cursor = 0
  let charactersSeen = 0

  while (cursor < nextValue.length && charactersSeen < charactersBeforeCursor) {
    if (/[A-Z0-9]/.test(nextValue[cursor])) charactersSeen += 1
    cursor += 1
  }

  if (keepTrailingHyphen && selectionStart >= value.length && nextValue.endsWith('-')) cursor += 1

  return { value: nextValue, cursor }
}

// Firestore Timestamp -> "27 Nov 2026"
export function formatDate(timestamp) {
  const date = timestamp?.toDate?.()
  if (!date) return '—'
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Firestore Timestamp -> "10:45 am"
export function formatTime(timestamp) {
  const date = timestamp?.toDate?.()
  if (!date) return ''
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export function isToday(timestamp) {
  const date = timestamp?.toDate?.()
  if (!date) return false
  return date.toDateString() === new Date().toDateString()
}

// Turns Firebase error codes into messages a person can understand.
export function friendlyError(error) {
  const messages = {
    'auth/invalid-credential': 'Incorrect email or password.',
    // Google sign-in
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',
    'auth/operation-not-allowed': 'Google sign-in is not turned on yet. Ask your Washio 360 admin to enable it in Firebase.',
    'auth/unauthorized-domain': 'Google sign-in is not allowed on this web address yet. Add it under Firebase Authentication > Settings > Authorized domains.',
    'auth/account-exists-with-different-credential': 'This email already uses a different sign-in method. Sign in with your email and password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
    'auth/email-already-in-use': 'This email is already used by another account.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'permission-denied': 'You do not have permission to do this.',
    unavailable: 'Cannot reach the server. Check your internet connection.',
    'functions/internal': 'Something went wrong on the server. Please try again, or sign in with your password.',
  }
  return messages[error?.code] || error?.message || 'Something went wrong. Please try again.'
}
