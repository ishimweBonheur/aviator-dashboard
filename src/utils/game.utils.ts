export const stamp = (value?: string | number | null) => value ? new Date(value).toLocaleString() : '—'
export function duration(start?: string | null, end?: string | null) {
  if (!start || !end) return '—'
  const ms = Date.parse(end) - Date.parse(start)
  return ms >= 0 ? (ms / 1000).toLocaleString() + ' s' : '—'
}

