import { useRealtimeStore } from '@/services/websocket/realtime.service'
import { stamp } from '@/utils/game.utils'

export default function BetActivity() {
  const connection = useRealtimeStore(s => s.connection)
  const recovery = useRealtimeStore(s => s.recovery)
  const activity = useRealtimeStore(s => s.activity)
  const events = activity.filter(e => e.type.startsWith('BET_') || e.type === 'ROUND_SETTLED')
  const status = connection !== 'connected' ? connection : recovery === 'ready' ? 'connected' :
    recovery === 'error' ? 'stale' : 'synchronizing'
  return <details className="rounded-lg border bg-card p-4">
    <summary className="cursor-pointer type-title">Recent public activity · {status}</summary>
    <p className="mt-3 type-caption text-muted-foreground">Activity notifications only. The report may take a few seconds to reflect changes.</p>
    {!events.length ? <p className="mt-2">No recent events.</p> :
      <ul className="mt-2 divide-y">{events.map(e => <li key={e.timestamp + e.type + ('bet_id' in e ? e.bet_id : e.round_id)}
        className="flex flex-wrap justify-between gap-2 py-2 type-description">
        <span>{e.type.replaceAll('_',' ')} · Round #{e.round_id}</span><time dateTime={e.timestamp}>{stamp(e.timestamp)}</time>
      </li>)}</ul>}
  </details>
}
