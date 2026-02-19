import { formatDate, formatDateShort, convertAttachmentDates } from '../../src/utils/dates'

describe('formatDate', () => {
  test('parses SQLite datetime string as UTC and formats correctly', () => {
    // '2026-02-18 10:43:04' → appends Z → UTC
    const result = formatDate('2026-02-18 10:43:04')
    expect(result).toMatch(/18\/02\/2026/)
    expect(result).not.toBe('-')
  })

  test('returns "-" for null input', () => {
    expect(formatDate(null)).toBe('-')
  })

  test('returns "-" for undefined input', () => {
    expect(formatDate(undefined)).toBe('-')
  })

  test('returns "-" for invalid date string', () => {
    expect(formatDate('not-a-date')).toBe('-')
  })
})

describe('formatDateShort', () => {
  test('returns compact dd/mm HH:MM format', () => {
    const result = formatDateShort('2026-02-18 10:43:04')
    expect(result).toMatch(/18\/02 \d{2}:\d{2}/)
  })

  test('returns "-" for null', () => {
    expect(formatDateShort(null)).toBe('-')
  })
})

describe('convertAttachmentDates', () => {
  test('converts RFC 1123 dates in HTML string', () => {
    const html = 'Date: Wed, 18 Feb 2026 13:17:24 GMT end'
    const result = convertAttachmentDates(html)
    expect(result).not.toContain('GMT')
    expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  test('converts ISO-Z dates in HTML string', () => {
    const html = 'Time: 2026-02-18T13:17:24Z end'
    const result = convertAttachmentDates(html)
    expect(result).not.toContain('2026-02-18T13:17:24Z')
    expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  test('leaves non-date text unchanged', () => {
    const html = '<h4>Request</h4><pre>GET /api</pre>'
    expect(convertAttachmentDates(html)).toBe(html)
  })
})
