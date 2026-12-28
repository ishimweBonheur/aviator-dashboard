import { useSearchParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { stamp } from '@/utils/game.utils'
import { Heading, Lookup, Pending } from '@/components/game/Common'
import GameRoundsTable from '@/components/game/GameRoundsTable'
import RoundCharts from '@/components/game/RoundCharts'
import { statuses } from '@/schemas/game.schema'
import { useHistory } from '@/hooks/game/useGame'

function date(value: string | null) {
  if (!value || !/^\d{4}-\d\d-\d\d$/.test(value)) return
  const local = new Date(value + 'T00:00:00')
  return Number.isFinite(local.getTime()) ? local.toISOString() : undefined
}

export default function GameRoundsPage() {
  const [search,setSearch] = useSearchParams()
  const page = Math.max(1, Math.min(1000000,parseInt(search.get('page') ?? '') || 1))
  const size = [10,25,50,100].find(n => String(n) === search.get('size')) ?? 25
  const status = statuses.find(s => s === search.get('status'))
  const query = useHistory({ page, page_size: size, status, from: date(search.get('from')), to: date(search.get('to')) })
  const move = (n: number) => setSearch({ ...Object.fromEntries(search), page: String(n) })
  const data = query.data
  return <div className="min-w-0 space-y-4">
    <Heading title="Game Rounds" busy={query.isFetching} refresh={() => query.refetch()}/>
    <Card className="game-panel">
      <Lookup/>
      <form key={search.toString()} className="flex flex-wrap items-end gap-3" onSubmit={e => {
        e.preventDefault()
        const next = new URLSearchParams()
        new FormData(e.currentTarget).forEach((v,k) => { if (v) next.set(k,String(v)) })
        setSearch(next)
      }}>
        <label className="grid gap-1 type-caption">Status<select className="game-field" name="status" defaultValue={status}>
          <option value="">All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        {['from','to'].map(key => <label key={key} className="grid gap-1 type-caption">{key === 'from' ? 'Created from' : 'Before'}
          <input className="game-field" type="date" name={key} defaultValue={search.get(key) ?? ''}/></label>)}
        <label className="grid gap-1 type-caption">Page size<select className="game-field" name="size" defaultValue={size}>
          {[10,25,50,100].map(s => <option key={s}>{s}</option>)}</select></label>
        <Button>Apply</Button><Button variant="outline" type="button" onClick={() => setSearch({})}>Reset</Button>
      </form>
    </Card>
    {query.isError || !data ? <Pending error={query.error}/> : <>
      <RoundCharts rows={data.items}/>
      <Card className="game-panel">
        {query.isStale && !query.isFetching && <p className="type-caption text-muted-foreground">Showing a saved page. Refresh for the latest rounds.</p>}
        {data.items.length ? <GameRoundsTable rows={data.items}/> : <p>No matching rounds.</p>}
        <div className="flex flex-wrap items-center gap-3 type-caption">
          <span className="mr-auto">{data.total.toLocaleString()} matches · Updated {stamp(query.dataUpdatedAt)}</span>
          <Button variant="outline" disabled={page <= 1} onClick={() => move(page-1)}>Previous</Button>
          Page {page}
          <Button variant="outline" disabled={page * size >= data.total} onClick={() => move(page+1)}>Next</Button>
        </div>
      </Card>
    </>}
  </div>
}
