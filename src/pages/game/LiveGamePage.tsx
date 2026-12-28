import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { StreamPanel } from '@/components/dashboard/RealtimeMonitor'
import { stamp } from '@/utils/game.utils'
import { Heading, Pending } from '@/components/game/Common'
import { useAccount } from '@/hooks/auth/useSession'
import { useCompleted } from '@/hooks/game/useGame'
import { realtimeConnection, useRealtimeStore } from '@/services/websocket/realtime.service'

export default function LiveGamePage() {
  const account = useAccount()
  const latest = useCompleted()
  const last = latest.data?.[0]
  const current = useRealtimeStore(s => s.runningRound ?? s.upcomingRound)
  const ready = useRealtimeStore(s => s.recovery === 'ready' && s.connection === 'connected')
  return <div className="space-y-4">
    <Heading title="Live Game" busy={latest.isFetching} refresh={() => {
      realtimeConnection.requestSnapshot()
      void latest.refetch()
    }}/>
    <StreamPanel showBetsLink={account.permissions.includes('reports.view')}/>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="game-panel">
        <h3>Round timing</h3>
        {ready && current ? <>
          <Link className="type-id text-link" to={'/game/rounds/' + current.id}>Round ID {current.id}</Link>
          <p>Opened · {stamp(current.betting_opened_at)}</p><p>Started · {stamp(current.started_at)}</p>
        </> : <p>{ready ? 'No current round' : 'Waiting for synchronization'}</p>}
      </Card>
      <Card className="game-panel">
        <h3>Latest published settlement</h3>
        {latest.isError || !latest.data ? <Pending error={latest.error}/> : last ?
          <><Link className="type-stat text-link" to={'/game/rounds/' + last.id}>#{last.id} · {last.crash_point ? last.crash_point + '×' : '—'}</Link>
            <p>Crashed · {stamp(last.ended_at)}</p></> : 'No settlements yet.'}
        <p className="type-caption text-muted-foreground">Published history can lag the live stream. Checked {stamp(latest.dataUpdatedAt)}</p>
      </Card>
    </div>
  </div>
}
