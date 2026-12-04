// Pure helpers: vehicle numbers, filters, analytics date ranges
import { describe, expect, it } from 'vitest'
import { formatVehicleNumber, isValidVehicleNumber, normalizeVehicleNumber } from '../src/utils/helpers'
import { getVehicleArea, makeDateMatcher, matchesArea } from '../src/utils/filters'
import { fetchStartFor, normalizeRange } from '../src/utils/analyticsRange'

const ts = (date) => ({ toDate: () => date })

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
