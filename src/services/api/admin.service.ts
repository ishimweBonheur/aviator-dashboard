import { z } from 'zod'
import { http } from '@/services/api/http.service'
import type { Page } from '@/types/navigation.types'

const row = z.record(z.string(), z.unknown())
const rows = z.array(row)
const list = z.object({ items: rows.nullable(), total: z.number().optional() })
const catalog = z.array(z.object({ permissions: rows }))
function summarize(values: Record<string, unknown>, prefix = ''): Record<string, string | number> {
  const result: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(values)) {
    const name = prefix + key
    if (Array.isArray(value)) result[name] = value.map(v => JSON.stringify(v)).join(', ') || '—'
    else if (value && typeof value === 'object') Object.assign(result, summarize(row.parse(value), name + ' / '))
    else result[name] = value == null ? '—' : String(value)
  }
  return result
}

export async function loadReport(page: Page, position: number, filters: Record<string, string>, signal: AbortSignal) {
  const params = page.pagination === 'page' ? { page: position + 1, page_size: 25 }
    : page.pagination && position ? { [page.pagination]: position } : undefined
  const { data } = await http.get<unknown>('/api/admin/' + page.resource, { params: { ...filters, ...params }, signal })
  const empty: Record<string, string | number> = {}
  if (page.pagination === 'before') {
    const items = rows.parse(data)
    const last = items.at(-1)?.id
    return { items, next: items.length === 100 && typeof last === 'number' ? last : null, summary: empty }
  }
  if (page.pagination) {
    const result = list.parse(data)
    const items = result.items ?? []
    const last = items.at(-1)?.id
    const next = page.pagination === 'page'
      ? (position + 1) * 25 < (result.total ?? 0) ? position + 1 : null
      : items.length === 50 && typeof last === 'number' ? last : null
    return { items, next, summary: empty }
  }
  if (page.resource === 'roles') return { items: rows.parse(data), next: null, summary: empty }
  if (page.resource === 'permissions') {
    return { items: catalog.parse(data).flatMap(group => group.permissions), next: null, summary: empty }
  }
  const { daily, ...values } = row.parse(data ?? { status: 'No current game' })
  return { items: rows.nullish().parse(daily) ?? [], next: null, summary: summarize(values) }
}
