export function toCsv(rows: Record<string, unknown>[], columns?: string[]): string {
  if (rows.length === 0) {
    return columns && columns.length > 0 ? columns.join(',') + '\n' : ''
  }
  const cols = columns && columns.length > 0 ? columns : Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  const escape = (value: unknown) => {
    if (value === null || value === undefined) return ''
    const s = String(value)
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const header = cols.join(',')
  const lines = rows.map((row) => cols.map((c) => escape(row[c])).join(','))
  return [header, ...lines].join('\n') + '\n'
}

export function csvResponse(filename: string, csv: string): Response {
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
