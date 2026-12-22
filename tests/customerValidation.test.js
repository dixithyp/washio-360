// Customer details must be proper data: names without numbers, real mobile numbers,
// complete Indian vehicle numbers — each with a clear message when something is wrong.
import { describe, expect, it } from 'vitest'
import { cleanNameInput, customerErrors, hasErrors, mobileError, nameError, vehicleError, vehicleWatermark } from '../src/utils/customerValidation'

describe('name', () => {
  it('accepts normal names', () => {
    for (const n of ['Ravi Kumar', 'K. Ravi', "D'Souza", 'Anne-Marie', 'ರವಿ ಕುಮಾರ್']) expect(nameError(n)).toBe('')
  })
  it('rejects numbers with a clear message', () => {
    expect(nameError('Ravi123')).toBe('A name cannot contain numbers.')
  })
  it('rejects symbols, empty and too-short names', () => {
    expect(nameError('Ravi@home')).toMatch(/letters only/)
    expect(nameError('   ')).toBe('Please enter the full name.')
    expect(nameError('R')).toBe('The name is too short.')
  })
  it('drops numbers while typing and says so', () => {
    expect(cleanNameInput('Ravi1')).toEqual({ value: 'Ravi', removed: true })
    expect(cleanNameInput('Ravi Kumar')).toEqual({ value: 'Ravi Kumar', removed: false })
  })
})

describe('mobile', () => {
  it('accepts a 10-digit Indian mobile', () => expect(mobileError('9876543210')).toBe(''))
  it('explains what is wrong', () => {
    expect(mobileError('98765')).toBe('A mobile number has 10 digits (5 entered).')
    expect(mobileError('5876543210')).toMatch(/start with 6, 7, 8 or 9/)
    expect(mobileError('')).toBe('Please enter the mobile number.')
  })
})

describe('vehicle number', () => {
  it('accepts complete Indian numbers', () => {
    for (const v of ['KA-19-AB-1234', 'KA19AB1234', 'KA-19-A-1234', 'DL-3-CAB-1234', 'KA-01-1234', '22-BH-1234-AB']) expect(vehicleError(v)).toBe('')
  })
  it('rejects incomplete or wrong numbers with a helpful message', () => {
    expect(vehicleError('KA-19')).toBe('Please enter the vehicle registration number.')
    expect(vehicleError('KA-19-AB-12')).toMatch(/end with 4 digits/)
    expect(vehicleError('1234')).toMatch(/2-letter state code/)
    expect(vehicleError('KA-AB-1234')).toMatch(/RTO number/)
  })
  it('shows the rest of the example as a watermark while typing', () => {
    expect(vehicleWatermark('KA-19-')).toBe('AB-1234')
    expect(vehicleWatermark('KA-19-AB-1')).toBe('234')
    expect(vehicleWatermark('KA-19-AB-1234')).toBe('')
    expect(vehicleWatermark('KA-1A')).toBe('') // stopped matching the example's shape
  })
})

describe('whole form', () => {
  it('flags every wrong field at once', () => {
    const errors = customerErrors({ fullName: 'Ravi9', mobile: '123', vehicleNumber: 'KA-19', vehicleType: 'Car' })
    expect(hasErrors(errors)).toBe(true)
    expect(errors.fullName).not.toBe('')
    expect(errors.mobile).not.toBe('')
    expect(errors.vehicleNumber).not.toBe('')
    expect(errors.vehicleType).toBe('')
  })
  it('passes proper data', () => {
    expect(hasErrors(customerErrors({ fullName: 'Ravi Kumar', mobile: '9876543210', vehicleNumber: 'KA-19-AB-1234', vehicleType: 'Bike' }))).toBe(false)
  })
})
