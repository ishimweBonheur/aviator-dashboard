import { z } from 'zod'
import { http } from '@/services/api/http.service'
import type { AccountChange } from '@/types/management.types'

const grants = z.object({
  role: z.object({ id: z.number(), name: z.string(), version: z.number().int() }),
  permission_ids: z.array(z.number().int()),
})
const catalog = z.array(z.object({
  category: z.string(),
  permissions: z.array(z.object({ id: z.number(), name: z.string(), code: z.string() })),
}))

export async function getAccess(id: number, signal: AbortSignal) {
  const [current, all] = await Promise.all([
    http.get('/api/admin/roles/' + id + '/permissions', { signal }),
    http.get('/api/admin/permissions', { signal }),
  ])
  const result = grants.parse(current.data)
  if (result.role.id !== id) throw new Error('Unexpected role')
  return { ...result, groups: catalog.parse(all.data) }
}

export async function replaceAccess(id: number, version: number, ids: number[]) {
  await http.put('/api/admin/roles/' + id + '/permissions', { version, permission_ids: ids })
}

export async function getDetails(resource: 'users' | 'rounds' | 'effective', id: number, signal: AbortSignal) {
  const path = resource === 'effective' ? 'users/' + id + '/permissions' : resource + '/' + id
  const response = await http.get<unknown>('/api/admin/' + path, { signal })
  return z.record(z.string(), z.unknown()).parse(response.data)
}

export async function changeAccount(id: number, change: AccountChange) {
  const path = '/api/admin/users/' + id + '/'
  if ('direction' in change) await http.post(path + 'wallet-adjustments', change)
  else await http.patch(path + ('role' in change ? 'role' : 'status'), change)
}
