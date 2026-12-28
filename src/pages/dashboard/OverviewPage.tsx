import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowRightLeft, CalendarDays, ChartColumn, ShieldCheck, TrendingUp, Trophy, Users, Wallet, Activity } from 'lucide-react'
import { useOverview } from '@/hooks/dashboard/useOverview'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChartHeading, Figure, Metric, Ring } from '@/components/dashboard/OverviewWidgets'
import TrendChart from '@/components/dashboard/TrendChart'
import { money, percent } from '@/utils/formatMetric'

export default function OverviewPage() {
  const [days, setDays] = useState(7)
  const { overview, current, previous, labels, reports, recent, review } = useOverview(days)
  const now = current.data
  const prior = previous.data
  const stats = overview.data
  const deposits = Number(now?.deposits)
  const volume = deposits + Number(now?.withdrawals)
  const depositShare = volume ? deposits / volume * 100 : 0

  const activity = <Card className="overview-card">
    <h3 className="flex items-center gap-2 type-title"><Activity className="size-5 text-chart-1"/>Platform activity</h3>
    {stats ? <dl className="grid gap-3">
      {Object.entries({ 'Total users': stats.total_users, 'Active users': stats.active_users,
        'Active bets': stats.active_bets, 'Total bets': stats.total_bets }).map(([label,value]) =>
        value != null && <div key={label} className="flex justify-between gap-2 border-b pb-2 last:border-0">
          <dt className="type-description text-muted-foreground">{label}</dt><dd className="font-semibold tabular-nums">{value.toLocaleString()}</dd>
        </div>)}
    </dl> : overview.isError ? <Button variant="outline" onClick={() => overview.refetch()}>Retry overview</Button> : 'Loading activity…'}
  </Card>

  const transactions = review && <Card className="overview-card">
    <div className="flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 type-title"><Wallet className="size-5 text-chart-1"/>Recent transactions</h3>
      <Link className="flex shrink-0 items-center gap-1 type-caption text-link" to="/transactions">View all <ArrowRight size={14}/></Link>
    </div>
    {recent.isError ? <Button variant="outline" onClick={() => recent.refetch()}>Retry transactions</Button>
      : !recent.data ? 'Loading transactions…' : !recent.data.length ? 'No transactions yet.' :
      <Table>
        <TableHeader className="bg-muted"><TableRow>
          {['#','Player ID','Amount','Type','Date'].map(label => <TableHead className="h-8" key={label}>{label}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>{recent.data.map(tx => <TableRow key={tx.id}>
          <TableCell>{tx.id}</TableCell><TableCell>{tx.user_id}</TableCell>
          <TableCell>{money(tx.amount)}</TableCell><TableCell>{tx.type}</TableCell>
          <TableCell>{new Date(tx.created_at).toLocaleString()}</TableCell>
        </TableRow>)}</TableBody>
      </Table>}
  </Card>

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-[28px] leading-tight font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">Overview of platform performance and activity</p>
      </div>
      {reports && <label className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5">
        <CalendarDays size={16}/>
        <select className="bg-card type-control" aria-label="Analytics period" value={days}
          onChange={event => setDays(Number(event.target.value))}>
          {[7,14,30].map(n => <option key={n} value={n}>
            {days === n ? labels[0] + ' – ' + labels.at(-1) + ' · UTC' : 'Last ' + n + ' days'}
          </option>)}
        </select>
      </label>}
    </div>
    {reports && !now && (current.isError ? <Button variant="outline" onClick={() => current.refetch()}>Retry analytics</Button>
      : <p role="status">Loading analytics…</p>)}
    {now && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Total stakes" icon={TrendingUp} value={money(now.total_wagered)} current={Number(now.total_wagered)}
        previous={Number(prior?.total_wagered)} series={now.series.map(d => d.wagered)}/>
      <Metric label="Total payouts" icon={Wallet} value={money(now.total_payouts)} current={Number(now.total_payouts)}
        previous={Number(prior?.total_payouts)} series={now.series.map(d => d.payouts)}/>
      <Metric label="Active players" icon={Users} value={now.active_players.toLocaleString()} current={now.active_players}
        previous={prior?.active_players} series={now.series.map(d => d.players)}/>
      <Metric label="Gross margin" icon={Trophy} value={percent(Number(now.house_margin_percent))} current={Number(now.house_margin_percent)}
        previous={Number(prior?.house_margin_percent)} series={now.series.map(d => d.margin)}/>
    </div>}
    <div className={`grid items-start gap-3 ${now || review ? 'xl:grid-cols-[minmax(0,1fr)_minmax(17rem,23%)]' : ''}`}>
      <div className="grid min-w-0 gap-3">
        {now && <>
          <div className="grid gap-3 lg:grid-cols-[minmax(21rem,45%)_minmax(0,1fr)]">
            <Card className="overview-card">
              <h3 className="flex items-center gap-2 type-title"><ChartColumn className="size-5 text-chart-1"/>Revenue performance</h3>
              <div className="flex flex-1 flex-wrap items-center justify-center gap-4">
                <Ring value={Number(now.rtp_percent)} caption="Payout ratio"/>
                <div className="min-w-40 flex-1">
                  <p className="type-description">Gross gaming revenue</p>
                  <strong className="mt-1 block type-stat break-words">{money(now.ggr)}</strong>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Figure label="Previous" value={money(prior?.ggr)}/>
                    <Figure label="Margin" value={percent(Number(now.house_margin_percent))}/>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 type-caption"><span className="size-2.5 rounded-full bg-primary"/>Payouts
                <span className="ml-2 size-2.5 rounded-full bg-accent"/>Retained stakes</div>
            </Card>
            <Card className="overview-card min-h-[17rem]">
              <ChartHeading title="Daily revenue" icon={TrendingUp} comparison={!!prior}/>
              <TrendChart name="Daily gross gaming revenue" labels={labels} values={now.series.map(d => d.revenue)}
                previous={prior?.series.map(d => d.revenue)}/>
            </Card>
          </div>
          <Card className="overview-card">
            <ChartHeading title="Bet activity" icon={ArrowRightLeft} comparison={!!prior}/>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="lg:w-52"><span className="type-description">Settled bets</span>
                <strong className="block type-stat">{now.bet_count.toLocaleString()}</strong>
                <div className="mt-3 flex gap-2"><Figure label="Current" value={now.bet_count.toLocaleString()}/>
                  <Figure label="Previous" value={prior?.bet_count.toLocaleString() ?? '—'}/></div>
              </div>
              <TrendChart name="Daily settled bets" labels={labels} values={now.series.map(d => d.bets)}
                previous={prior?.series.map(d => d.bets)}/>
            </div>
          </Card>
        </>}
        {transactions}
        {!now && !review && activity}
      </div>
      <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-1">
        {now && <>
          <Card className="overview-card">
            <h3 className="flex items-center gap-2 type-title"><ShieldCheck className="size-5 text-success"/>Payout health</h3>
            <div><span className="type-description">Total paid out</span>
              <strong className="block type-stat break-words">{money(now.total_payouts)}</strong>
              <progress aria-label="Payout ratio" className="mt-2 block h-2 w-full" value={Number(now.rtp_percent)} max={100}/>
            </div>
            {stats && <div className="flex gap-2">
              <Figure label="Pending deposits" value={stats.pending_deposits?.toLocaleString() ?? '—'}/>
              <Figure label="Pending withdrawals" value={stats.pending_withdrawals?.toLocaleString() ?? '—'}/>
            </div>}
          </Card>
          <Card className="overview-card">
            <h3 className="type-title">Payment breakdown</h3>
            <div className="flex flex-wrap items-center gap-4">
              <Ring value={depositShare} green/>
              <div className="min-w-0 flex-1 space-y-2 type-caption">
                <p className="break-words"><span className="text-success-text">Deposits</span><br/>{money(now.deposits)}</p>
                <p className="break-words">Withdrawals<br/>{money(now.withdrawals)}</p>
              </div>
            </div>
          </Card>
        </>}
        {(now || review) && activity}
      </div>
    </div>
  </div>
}
