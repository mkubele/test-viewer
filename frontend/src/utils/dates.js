// SQLite stores dates as "2026-02-18 10:43:04" (no timezone, space separator).
// Replacing space with 'T' makes it ISO 8601 local-time, which browsers parse as local.

function parse(str) {
  if (!str) return null
  // SQLite stores UTC without timezone marker; append Z so the browser parses as UTC
  const d = new Date(String(str).replace(' ', 'T') + 'Z')
  return isNaN(d) ? null : d
}

function fmt(d) {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  const HH = String(d.getHours()).padStart(2, '0')
  const MM = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm}/${yyyy} ${HH}:${MM}`
}

// dd/mm/yyyy HH:MM  — for table cells
export function formatDate(str) {
  const d = parse(str)
  return d ? fmt(d) : '-'
}

// dd/mm HH:MM  — compact label for chart axes
export function formatDateShort(str) {
  const d = parse(str)
  if (!d) return '-'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const HH = String(d.getHours()).padStart(2, '0')
  const MM = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm} ${HH}:${MM}`
}

// Convert UTC dates inside attachment HTML to local time.
// Handles RFC 1123 (Wed, 18 Feb 2026 13:17:24 GMT) and ISO-Z (2026-02-18T13:17:24Z).
export function convertAttachmentDates(html) {
  const rfc1123 = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT\b/g
  const iso8601z = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\b/g
  const convert = (str) => {
    const d = new Date(str)
    return isNaN(d) ? str : fmt(d)
  }
  return html.replace(rfc1123, convert).replace(iso8601z, convert)
}
