import { syncProfile } from '@/services/auth/session.service'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { getAccess, replaceAccess } from '@/services/api/management.service'
import { ApiError } from '@/services/api/ApiError'

function locked(role: string, code: string) {
  if (role === 'ADMIN') return ['profile.view','permissions.manage','roles.assign','staff.manage','audit.view','wallet.own','bets.own'].includes(code)
  if (role === 'USER') return !['profile.view','wallet.own','bets.own'].includes(code)
  if (code === 'players.suspend') return role !== 'MANAGER'
  return ['permissions.manage','roles.assign','staff.manage','config.manage','wallet.adjust','wallet.own','bets.own'].includes(code)
}

export default function PermissionEditor({ id, close }: { id: number; close: () => void }) {
  const client = useQueryClient()
  const [conflict, setConflict] = useState(false)
  const query = useQuery({
    queryKey: ['admin', 'grants', id],
    queryFn: ({ signal }) => getAccess(id, signal),
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
  const save = useMutation({
    mutationFn: ({ version, ids }: { version: number; ids: number[] }) => replaceAccess(id, version, ids),
    onSuccess: () => {
      close()
      void syncProfile().catch(() => {})
      void client.invalidateQueries()
    },
    onError: error => {
      if (error instanceof ApiError && error.status === 409) {
        setConflict(true)
        void query.refetch()
      }
    },
  })
  if (query.isError) return <Button onClick={() => query.refetch()}>Retry loading permissions</Button>
  if (!query.data || query.isFetching) return <p>Loading permissions…</p>
  const { role, groups, permission_ids } = query.data
  return <form key={role.version} className="grid gap-5" onSubmit={event => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const ids = new Set(permission_ids)
    for (const group of groups) for (const permission of group.permissions) {
      if (locked(role.name, permission.code)) continue
      if (values.has(String(permission.id))) ids.add(permission.id)
      else ids.delete(permission.id)
    }
    if (window.confirm('Replace grants for every ' + role.name + ' account? Unchecked grants will be revoked.')) {
      save.mutate({ version: role.version, ids: [...ids] })
    }
  }}>
    <h3>{role.name} · Version {role.version}</h3>
    {conflict && <p role="alert">Conflict. Latest grants reloaded. Review them before saving again.</p>}
    {groups.map(group => <fieldset key={group.category} className="space-y-2">
      <legend className="type-title">{group.category}</legend>
      {group.permissions.map(p => <label key={p.id} className="flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-primary" name={String(p.id)}
          defaultChecked={permission_ids.includes(p.id)} disabled={locked(role.name, p.code) || save.isPending}/>
        {p.name}
      </label>)}
    </fieldset>)}
    {save.isError && !conflict && <p role="alert">Could not save grants. Check your access.</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={close}>Cancel</Button>
      <Button disabled={save.isPending}>Save permissions</Button>
    </div>
  </form>
}
