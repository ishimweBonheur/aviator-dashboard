import { useAccount } from '@/hooks/auth/useSession'
import ReportFilters from '@/components/dashboard/ReportFilters'
import CreateAccountDialog from '@/components/users/CreateAccountDialog'
import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import ReportTable from '@/components/dashboard/ReportTable'
import { useReport } from '@/hooks/dashboard/useReport'
import RealtimeMonitor from '@/components/dashboard/RealtimeMonitor'
import { readPublicGameSnapshot } from '@/services/api/game.service'
import type { Page } from '@/types/navigation.types'

export default function DashboardPage({ page }: { page: Page }) {
  const account = useAccount()
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [history, setHistory] = useState([0])
  const { data, isError, isFetching, refetch } = useReport(page, history.at(-1) ?? 0, filters)
  const monitorRealtime = page.resource === 'game/status'
  const next = data?.next
  return <div className="space-y-5">
    <div className="summary flex flex-wrap items-center justify-between gap-3 rounded-lg p-5">
      <h2 className="type-page">{page.label}</h2>
      {account.role === 'ADMIN' && account.permissions.includes('staff.manage') &&
        ['users','staff'].includes(page.resource) && <CreateAccountDialog player={page.resource === 'users'}/>}
      <Button variant="outline" disabled={isFetching} onClick={() => refetch()}><RefreshCw/>Refresh</Button>
    </div>
    {monitorRealtime && <RealtimeMonitor syncSnapshot={readPublicGameSnapshot}
      showBetsLink={account.permissions.includes('reports.view')}/>}
    <ReportFilters page={page} apply={values => { setHistory([0]); setFilters(values) }} />
    {isError ? <p role="alert">Could not load this report. Check your access or refresh to retry.</p>
      : !data ? <p role="status">Loading…</p> : <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Object.entries(data.summary).map(([key, value]) =>
            <Card key={key} className="analytics gap-2 p-5">
              <span className="type-stat-label text-muted-foreground uppercase">{key.replaceAll('_', ' ')}</span>
              <strong className="type-stat break-all">{value}{key.endsWith('_percent') && '%'}</strong>
            </Card>
          )}
        </div>
        {(page.pagination || ['analytics','roles','permissions'].includes(page.resource)) && <Card className="gap-0 overflow-hidden py-0">
          <ReportTable resource={page.resource} items={data.items}/>
          {(history.length > 1 || next != null) && <div className="flex items-center justify-end gap-3 border-t p-3">
            <Button variant="outline" disabled={history.length === 1} onClick={() => setHistory(history.slice(0,-1))}>Previous</Button>
            <span>Page {history.length}</span>
            <Button variant="outline" disabled={next == null} onClick={() => next != null && setHistory([...history, next])}>Next</Button>
          </div>}
        </Card>}
      </>}
  </div>
}
