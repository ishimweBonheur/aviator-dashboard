import { Link, useParams } from 'react-router-dom'
import { useDetail } from '@/hooks/game/useGame'
import { validId } from '@/services/api/game.service'
import { useAccount } from '@/hooks/auth/useSession'
import { stamp, duration } from '@/utils/game.utils'
import { CopyValue, Heading, Pending } from '@/components/game/Common'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function RoundDetailsPage() {
  const { id = '' } = useParams()
  const account = useAccount()
  const query = useDetail(id)
  const data = query.data
  const row = data?.round
  return <div className="space-y-4">
    <nav className="type-description" aria-label="Breadcrumb"><Link className="text-link" to="/game/rounds">Game Rounds</Link> / Round Details</nav>
    <Heading title="Round Details" busy={query.isFetching} refresh={validId(id) ? () => query.refetch() : undefined}/>
    {!validId(id) ? <p role="alert">Invalid round ID.</p> : query.isError || !row ? <Pending error={query.error}/> :
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="game-panel">
          <h3 className="flex items-center gap-2">Round #{id}<CopyValue label="round ID" value={id}/></h3>
          <span className="type-caption">{row.status} · Updated {stamp(query.dataUpdatedAt)}</span>
          {row.crash_point && <p className="type-stat">{row.crash_point}×</p>}
          <p>Duration · {duration(row.started_at,row.ended_at)}</p>
          {row.status === 'SETTLED' && <Button asChild><Link to={'/game/fairness?id=' + id}>Verify fairness</Link></Button>}
        </Card>
        <Card className="game-panel">
          <h3>Recorded lifecycle</h3>
          <ol className="space-y-4 border-l pl-5">
            {[['Created',row.created_at],['Opened',row.betting_opened_at],['Betting deadline',row.betting_closes_at],
              ['Started',row.started_at],['Crashed',row.ended_at]].map(([label,time]) => time &&
              <li key={label} className="flex flex-wrap justify-between gap-2"><span>{label}</span><time dateTime={time}>{stamp(time)}</time></li>)}
          </ol>
        </Card>
        {account.permissions.includes('reports.view') && data?.totals &&
          <Card className="game-panel lg:col-span-2">
            <h3>Financial summary</h3>
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Object.entries({ Bets: data.bets?.total, Wagered: data.totals.wagered, Payouts: data.totals.payouts,
                'Gross gaming revenue': data.totals.ggr }).map(([label,value]) => value != null &&
                <div key={label}><dt className="type-caption text-muted-foreground">{label}</dt><dd className="type-section break-all tabular-nums">{value}</dd></div>)}
            </dl>
            <p className="type-caption text-muted-foreground">Reported amounts · Currency unspecified by the API</p>
          </Card>}
      </div>}
  </div>
}
