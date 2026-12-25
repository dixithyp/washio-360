// Pure helpers: vehicle numbers, filters, analytics date ranges
import { describe, expect, it } from 'vitest'
import { formatName, formatVehicleNumber, isValidVehicleNumber, localDateString, normalizeVehicleNumber } from '../src/utils/helpers'
import { getVehicleArea, makeDateMatcher, matchesArea } from '../src/utils/filters'
import { fetchStartFor, normalizeRange } from '../src/utils/analyticsRange'

const ts = (date) => ({ toDate: () => date })

describe('names and dates', () => {
  it('saves and searches names in one form', () => {
    expect(formatName('  ravi   kumar ')).toBe('Ravi Kumar')
    expect(formatName("d'souza anne-marie k.rao")).toBe("D'Souza Anne-Marie K.Rao")
    expect(formatName('José McDonald')).toBe('José McDonald')
    expect(formatName('ರವಿ')).toBe('ರವಿ')
  })
  it('uses the local day for file names', () => {
    expect(localDateString(new Date(2026, 0, 5, 1, 30))).toBe('2026-01-05')
  })
})

describe('vehicle numbers', () => {
  it('normalises and formats', () => {
    expect(normalizeVehicleNumber('ka 19 ab-1234')).toBe('KA19AB1234')
    expect(formatVehicleNumber('KA19AB1234')).toBe('KA-19-AB-1234')
  })
  it('rejects the bare prefill and too-short numbers', () => {
    expect(isValidVehicleNumber('KA-19')).toBe(false)
    expect(isValidVehicleNumber('KA1')).toBe(false)
    expect(isValidVehicleNumber('KA-19-AB-1234')).toBe(true)
  })
})

describe('filters', () => {
  it('reads the RTO area from a number plate', () => {
    expect(getVehicleArea('KA19AB1234')).toMatchObject({ stateCode: 'KA', rto: 'KA19', label: 'KA 19' })
    expect(getVehicleArea('22BH1234AA').stateCode).toBe('BH')
    expect(getVehicleArea('ZZ99').stateCode).toBe('OTHER')
  })
  it('matches by state or RTO', () => {
    const c = { vehicleNumber: 'KA05MN2222' }
    expect(matchesArea(c, 'state:KA')).toBe(true)
    expect(matchesArea(c, 'rto:KA05')).toBe(true)
    expect(matchesArea(c, 'rto:KA01')).toBe(false)
  })
  it('date presets', () => {
    const now = new Date()
    const old = new Date(now)
    old.setDate(old.getDate() - 10)
    expect(makeDateMatcher('today')({ createdAt: ts(now) })).toBe(true)
    expect(makeDateMatcher('today')({ createdAt: ts(old) })).toBe(false)
    expect(makeDateMatcher('7days')({ createdAt: ts(old) })).toBe(false)
    expect(makeDateMatcher('30days')({ createdAt: ts(old) })).toBe(true)
  })
})

describe('analytics ranges', () => {
  it('falls back to 30 days for unknown values', () => {
    expect(normalizeRange('nonsense')).toBe('30')
    expect(normalizeRange('90')).toBe('90')
  })
  it('downloads the range plus the previous period, or everything for "all"', () => {
    const now = new Date(2026, 11, 3, 15, 0)
    expect(fetchStartFor('7', now)).toEqual(new Date(2026, 10, 20)) // 14 days incl. today
    expect(fetchStartFor('all', now)).toBeNull()
  })
})

import { ordinal } from '../src/utils/helpers'
describe('ordinal (visit numbers)', () => {
  it('writes 1st, 2nd, 3rd, 4th, 11th–13th, 21st, 22nd, 101st', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(
      ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th'],
    )
  })
})

import { formatDay } from '../src/utils/helpers'
describe('formatDay (registered date)', () => {
  const ts = (d) => ({ toDate: () => d })
  it('says Today and Yesterday, and the date for anything older', () => {
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    const older = new Date(now)
    older.setDate(now.getDate() - 5)
    expect(formatDay(ts(now))).toBe('Today')
    expect(formatDay(ts(yesterday))).toBe('Yesterday')
    expect(formatDay(ts(older))).toMatch(/\d{2} \w{3} \d{4}/)
    expect(formatDay(null)).toBe('—')
  })
})

import { whatsAppUrl } from '../src/utils/helpers'
describe('whatsAppUrl', () => {
  it('adds +91 to 10-digit numbers and handles empty ones', () => {
    expect(whatsAppUrl('9876543210')).toBe('https://wa.me/919876543210')
    expect(whatsAppUrl('919876543210')).toBe('https://wa.me/919876543210')
    expect(whatsAppUrl('')).toBeNull()
  })
})
