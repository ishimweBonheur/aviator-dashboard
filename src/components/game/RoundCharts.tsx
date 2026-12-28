import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui/card'
import type { Round } from '@/schemas/game.schema'

export function Plot({ title, data, line = false, series = 'Rounds' }: { series?: string; title: string; data: { label: string; value: number }[]; line?: boolean }) {
  return <Card className="game-panel">
    <h3 className="type-title">{title}</h3>
    {!data.length ? 'No observations.' : <div className="h-48 type-caption" role="group" aria-label={title}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ right: 14 }}>
          <CartesianGrid vertical={false} stroke="var(--border)"/>
          <XAxis dataKey="label" minTickGap={16} stroke="var(--muted-foreground)"/>
          <YAxis width={52} domain={[0,'auto']} allowDecimals={line} stroke="var(--muted-foreground)"
            tickFormatter={n => Intl.NumberFormat('en',{ notation: 'compact' }).format(n)}/>
          <Tooltip contentStyle={{ background: 'var(--card)', borderColor: 'var(--border)' }} cursor={{ fill: 'var(--muted)' }}/>
          {line ? <Line dataKey="value" name="Crash" unit="×" stroke="var(--chart-1)" strokeWidth={2} isAnimationActive={false}/> :
            <Bar dataKey="value" name={series} fill="var(--chart-1)" maxBarSize={56} radius={[4,4,0,0]} isAnimationActive={false}/>}
        </ComposedChart>
      </ResponsiveContainer>
    </div>}
  </Card>
}

export default function RoundCharts({ rows }: { rows: Round[] }) {
  const settled = rows.filter(r => r.status === 'SETTLED').reverse()
  const values = settled.flatMap(r => r.crash_point ? [{ label: '#' + r.id, value: Number(r.crash_point) }] : [])
  const buckets = ['<2','2–<5','5–<10','≥10'].map(label => ({ label, value: 0 }))
  for (const { value } of values) buckets[value < 2 ? 0 : value < 5 ? 1 : value < 10 ? 2 : 3].value++
  const counts = new Map<string,number>()
  for (const row of settled) {
    if (!row.ended_at) continue
    const day = new Date(row.ended_at).toLocaleDateString()
    counts.set(day,(counts.get(day) ?? 0) + 1)
  }
  return <>
    <div className="grid gap-3 sm:grid-cols-3">
      {[['Settled',settled.length],['Average crash',values.length ? (values.reduce((a,b) => a + b.value,0)/values.length).toFixed(2)+'×' : '—'],
        ['Highest crash',values.length ? Math.max(...values.map(v => v.value))+'×' : '—']].map(([title,value]) =>
        <Card key={title} className="game-panel"><span className="type-stat-label text-muted-foreground">{title} · This page</span><strong className="type-stat break-all">{value}</strong></Card>)}
    </div>
    {!!settled.length && <section className="space-y-2">
      <p className="type-caption text-muted-foreground">Settled rounds on this page · Historical observations only</p>
      <div className="grid gap-3 xl:grid-cols-3">
        <Plot title="Crash by round ID" data={values} line/>
        <Plot title="Multiplier distribution (×)" data={values.length ? buckets : []}/>
        <Plot title="Rounds by crash date" data={Array.from(counts,([label,value]) => ({ label,value }))}/>
      </div>
    </section>}
  </>
}
