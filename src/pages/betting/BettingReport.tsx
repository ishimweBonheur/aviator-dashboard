import { useSearchParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Heading, Pending } from '@/components/game/Common'
import BetActivity from '@/components/betting/BetActivity'
import BetAnalytics from '@/components/betting/BetAnalytics'
import BetTable from '@/components/betting/BetTable'
import { useBets } from '@/hooks/betting/useBets'
import { statuses, type Resource } from '@/schemas/betting.schema'
import { stamp } from '@/utils/game.utils'

const descriptions = {
  bets: ['All Bets','Placed bets across both panels, including automatic placements.'],
  'auto-bets': ['Auto Bets','Automatically placed bets. Each stake belongs to an actual placement. Current player settings are unavailable.'],
  'auto-cashouts': ['Auto Cashouts','Bets with a configured cashout target. Only the recorded cashout shows the executed multiplier.'],
}

function timestamp(raw: string | null) {
  if (!raw || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw)) return
  const date = new Date(raw)
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined
}

export default function BettingReport({ resource }: { resource: Resource }) {
  const [search,setSearch] = useSearchParams()
  const [title,description] = descriptions[resource]
  const size = [10,25,50,100].find(n => String(n) === search.get('size')) ?? 25
  const page = Math.max(1,Math.min(1000000,parseInt(search.get('page') ?? '') || 1))
  const status = statuses.find(s => s === search.get('status'))
  const lookup = search.get('bet') ?? ''
  const query = useBets(resource,{
    page, page_size: size, status, user_id: search.get('user_id') || undefined,
    round_id: search.get('round_id') || undefined, from: timestamp(search.get('from')), to: timestamp(search.get('to')),
  })
  const data = query.data
  const rows = lookup ? data?.items.filter(r => String(r.id) === lookup) : data?.items
  const move = (n: number) => {
    const next = new URLSearchParams(search)
    next.delete('bet')
    next.set('page',String(n))
    setSearch(next)
  }
  return <div className="min-w-0 space-y-4">
    <Heading title={title} busy={query.isFetching} refresh={() => query.refetch()}/>
    <p className="type-description text-muted-foreground">{description}</p>
    <Card className="game-panel">
      <form key={[page,size,status,search.get('from'),search.get('to'),search.get('user_id'),search.get('round_id')].join()} className="flex flex-wrap items-end gap-2" onSubmit={e => {
        e.preventDefault()
        const next = new URLSearchParams()
        new FormData(e.currentTarget).forEach((v,k) => { if (v) next.set(k,String(v)) })
        setSearch(next)
      }}>
        {['user_id','round_id'].map(key => <label className="grid gap-1 type-caption" key={key}>
          {key === 'user_id' ? 'Player ID' : 'Round ID'}
          <input className="game-field w-24" inputMode="numeric" pattern="[1-9][0-9]{0,18}" name={key} defaultValue={search.get(key) ?? ''}/>
        </label>)}
        <label className="grid gap-1 type-caption">Status<select className="game-field" name="status" defaultValue={status}>
          <option value="">All statuses</option>{statuses.map(s => <option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></label>
        {['from','to'].map(key => <label className="grid min-w-0 max-w-full gap-1 type-caption" key={key}>
          {key === 'from' ? 'Placed from' : 'Before'}
          <input className="game-field min-w-0" type="datetime-local" name={key} defaultValue={search.get(key) ?? ''}/>
        </label>)}
        <label className="grid gap-1 type-caption">Page size<select className="game-field" name="size" defaultValue={size}>
          {[10,25,50,100].map(n => <option key={n}>{n}</option>)}</select></label>
        <div className="flex gap-2"><Button>Apply</Button><Button type="button" variant="outline" onClick={() => setSearch({})}>Reset</Button></div>
      </form>
    </Card>
    {query.isPaused ? <p role="alert">Offline. Reconnect to load this report.</p> :
      query.isError || !data || !rows ? <Pending error={query.error}/> : <>
        <BetAnalytics rows={data.items} total={data.total}/>
        <Card className="game-panel">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="type-title">Transactions</h3>
            <label className="flex flex-wrap items-center gap-2 type-caption">Bet ID · This page
              <input className="game-field w-32" inputMode="numeric" value={lookup} onChange={e => {
                const next = new URLSearchParams(search)
                if (e.target.value) next.set('bet',e.target.value)
                else next.delete('bet')
                setSearch(next,{ replace:true })
              }}/>
            </label>
          </div>
          {rows.length ? <BetTable key={search.toString()} resource={resource} rows={rows}/> :
            <p role="status">{lookup ? 'Bet ID not found on this page.' : 'No matching transactions.'}</p>}
          <div className="flex flex-wrap items-center gap-3 type-caption">
            <span className="mr-auto">{query.isStale ? 'Saved results · ' : ''}Updated {stamp(query.dataUpdatedAt)}</span>
            <Button variant="outline" disabled={page <= 1} onClick={() => move(page-1)}>Previous</Button>
            Page {page}
            <Button variant="outline" disabled={page * size >= data.total} onClick={() => move(page+1)}>Next</Button>
          </div>
        </Card>
      </>}
    <BetActivity/>
  </div>
}
