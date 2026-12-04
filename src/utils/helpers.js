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

export function isValidVehicleNumber(value) {
  const normalized = normalizeVehicleNumber(value)
  return /^[A-Z0-9]{4,12}$/.test(normalized) && normalized !== 'KA19'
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
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
    'auth/email-already-in-use': 'This email is already used by another account.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'permission-denied': 'You do not have permission to do this.',
    unavailable: 'Cannot reach the server. Check your internet connection.',
    'auth/invalid-action-code': 'This sign-in link has expired or was already used. Please ask for a new one.',
    'auth/expired-action-code': 'This sign-in link has expired. Please ask for a new one.',
    'auth/invalid-email-link': 'This email does not match the one the sign-in link was sent to.',
    'auth/operation-not-allowed': 'Email-link sign-in is not turned on yet. Please use your password.',
    'auth/unauthorized-continue-uri': 'This website address is not allowed for sign-in links yet. Please use your password.',
    'auth/unauthorized-domain': 'This website address is not allowed for sign-in links yet. Please use your password.',
    'auth/quota-exceeded': 'Too many sign-in emails were sent today. Please use your password.',
    'functions/internal': 'Something went wrong on the server. Please try again, or sign in with your password.',
  }
  return messages[error?.code] || error?.message || 'Something went wrong. Please try again.'
}
