import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui/card'
import { Plot } from '@/components/game/RoundCharts'
import { statuses, type Bet } from '@/schemas/betting.schema'
import { rwf, summarize, statusLabel } from '@/utils/betting.utils'

export default function BetAnalytics({ rows, total }: { rows: Bet[]; total: number }) {
  const { stakes, payouts, daily } = useMemo(() => summarize(rows),[rows])
  const hasPayout = rows[0]?.payout !== undefined
  if (!rows.length) return <Card className="game-panel"><h3>{total.toLocaleString()} matching bets</h3>
    <p className="text-muted-foreground">No records on this page for summaries or activity charts.</p></Card>
  const counts = statuses.map(status => ({ label: statusLabel(status), value: rows.filter(r => r.status === status).length }))
  const points = daily.map(([date,day]) => ({
    date, count: day.count, stakes: Number(day.stakes)/100, payouts: Number(day.payouts)/100,
    exactStake: rwf(day.stakes), exactPayout: rwf(day.payouts),
  }))
  return <>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[['Matching bets',total.toLocaleString()],['Active · This page',counts[0].value],
        ['Placed stakes · This page',rwf(stakes)],hasPayout ? ['Recorded payouts · This page',rwf(payouts)] :
          ['Cashed out · This page',counts[2].value]].map(([name,value]) =>
        <Card className="game-panel" key={name}><span className="type-stat-label text-muted-foreground">{name}</span>
          <strong className="type-stat break-words">{value}</strong></Card>)}
    </div>
    <details className="rounded-xl border bg-card p-4">
      <summary className="cursor-pointer type-title">Page analytics · {rows.length} bets · {points[0].date} – {points.at(-1)?.date} UTC</summary>
      <p className="my-3 type-caption text-muted-foreground">Grouped by placement date. Placed stakes include cancelled bets. Only observed dates appear.</p>
      <div className="grid gap-3 xl:grid-cols-3">
        <Plot title="Bets by placement date" series="Bets" data={points.map(p => ({ label: p.date, value: p.count }))}/>
        <Plot title="Status distribution" series="Bets" data={counts}/>
        <Card className="game-panel">
          <h3 className="type-title">Placed stakes{hasPayout && ' and payouts'} · RWF</h3>
          <div role="group" aria-label="Daily amounts in RWF" className="h-48 type-caption">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points}>
                <CartesianGrid vertical={false} stroke="var(--border)"/>
                <XAxis dataKey="date" stroke="var(--muted-foreground)"/>
                <YAxis stroke="var(--muted-foreground)" tickFormatter={n => Intl.NumberFormat('en',{notation:'compact'}).format(n)}/>
                <Tooltip cursor={{fill:'var(--muted)'}} content={({active,payload}) => {
                  const point = payload?.[0]?.payload
                  return active && point ? <div className="rounded-md border bg-card p-3">{point.date}
                    <p>Stakes · {point.exactStake}</p>{hasPayout && <p>Payouts · {point.exactPayout}</p>}</div> : null
                }}/>
                <Bar dataKey="stakes" fill="var(--chart-1)" maxBarSize={36} isAnimationActive={false}/>
                {hasPayout && <Bar dataKey="payouts" fill="var(--chart-2)" maxBarSize={36} isAnimationActive={false}/>}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 type-caption"><span><span className="text-chart-1">■</span> Stakes</span>{hasPayout && <span><span className="text-chart-2">■</span> Payouts</span>}</div>
        </Card>
      </div>
    </details>
  </>
}
