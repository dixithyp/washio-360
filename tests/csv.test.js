// The customer CSV export must open correctly in Excel / Google Sheets.
import { describe, expect, it } from 'vitest'
import { toCsv } from '../src/utils/csv'

describe('toCsv', () => {
  it('writes a header and one line per customer', () => {
    expect(toCsv(['Name', 'Mobile'], [['Ravi Kumar', '9876543210']])).toBe('Name,Mobile\r\nRavi Kumar,9876543210')
  })

  it('keeps commas, quotes and line breaks inside one cell', () => {
    expect(toCsv(['Name'], [['Kumar, Ravi'], ['Ravi "RK" Kumar'], ['two\nlines']])).toBe(
      'Name\r\n"Kumar, Ravi"\r\n"Ravi ""RK"" Kumar"\r\n"two\nlines"',
    )
  })

  it('writes empty cells for missing values', () => {
    expect(toCsv(['A', 'B'], [[null, undefined]])).toBe('A,B\r\n,')
  })
})
