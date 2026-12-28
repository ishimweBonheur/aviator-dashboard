import PermissionGate from '@/components/auth/PermissionGate'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import PermissionEditor from '@/components/permissions/PermissionEditor'
import AccountActions from '@/components/users/AccountActions'
import { useAccount } from '@/hooks/auth/useSession'
import { getDetails } from '@/services/api/management.service'

function Details({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object') return <span className="break-all">{String(value ?? '—')}</span>
  return <dl className="grid min-w-0 gap-2">
    {Object.entries(value).map(([key, field]) => <div key={key} className="border-l pl-3">
      <dt className="type-caption text-muted-foreground capitalize">{key.replaceAll('_',' ')}</dt>
      <dd><Details value={field}/></dd>
    </div>)}
  </dl>
}

function RemoteDetails({ id, resource }: { id: number; resource: 'users' | 'rounds' | 'effective' }) {
  const query = useQuery({
    queryKey: ['admin', resource, 'detail', id],
    queryFn: ({ signal }) => getDetails(resource, id, signal),
  })
  if (query.isError) return <Button onClick={() => query.refetch()}>Retry loading details</Button>
  if (query.isPending) return <p>Loading…</p>
  return <Details value={query.data}/>
}

export default function RecordActions({ resource, item }: { resource: string; item: Record<string, unknown> }) {
  const [open, setOpen] = useState(false)
  const { permissions } = useAccount()
  const id = Number(item.id)
  const directory = resource === 'users' || resource === 'staff'
  if (!Number.isSafeInteger(id) || id < 1) return null
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetTrigger asChild><Button size="sm" variant="outline">{resource === 'roles' ? 'Manage permissions' : 'View'}</Button></SheetTrigger>
    <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-lg">
      <SheetTitle>{resource === 'roles' ? 'Role permissions' : directory ? 'Account' : resource === 'rounds' ? 'Round' : 'Audit event'} #{id}</SheetTitle>
      <SheetDescription>{String(item.email ?? item.name ?? item.action ?? item.status ?? resource)}</SheetDescription>
      {resource === 'roles' ? <PermissionEditor id={id} close={() => setOpen(false)}/>
        : resource === 'rounds' ? <RemoteDetails resource="rounds" id={id}/>
        : directory ? <>
          <AccountActions id={id} role={String(item.role)} status={String(item.status)}/>
          <PermissionGate permission="permissions.manage"><details>
            <summary className="cursor-pointer type-title">Effective permissions</summary>
            <RemoteDetails resource="effective" id={id}/>
          </details></PermissionGate>
          {permissions.includes(resource === 'users' ? 'players.view' : 'staff.manage')
            ? <RemoteDetails resource="users" id={id}/> : <Details value={item}/>}
        </> : <Details value={item}/>}
    </SheetContent>
  </Sheet>
}
