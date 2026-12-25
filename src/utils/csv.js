// Builds a CSV file and makes the browser download it.
// Starts with a "BOM" so Excel shows names in any language (e.g. Kannada) correctly.

function csvCell(value) {
  let s = String(value ?? '')
  // Names come from a public form: a cell starting with one of these would run as a formula
  // in Excel / Google Sheets. A leading ' makes it plain text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export function downloadCsv(fileName, header, rows) {
  const url = URL.createObjectURL(new Blob(['﻿' + toCsv(header, rows)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
