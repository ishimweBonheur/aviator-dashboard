import { useStream } from '@/hooks/game/useStream'
import { Link } from 'react-router-dom'
import { RefreshCw, Radio } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { realtimeConnection, useRealtimeStore } from '@/services/websocket/realtime.service'
import type { GameSnapshot, RealtimeEvent } from '@/types/realtime.types'

const connectionLabels = {
  disconnected: 'Disconnected',
  connecting: 'Connecting',
  connected: 'Connected',
  reconnecting: 'Reconnecting',
  error: 'Connection unavailable',
}

function activityText(event: RealtimeEvent) {
  switch (event.type) {
    case 'ROUND_OPENED': return `Round ${event.round_number} opened`
    case 'ROUND_STARTED': return `Round ${event.round_number} started`
    case 'ROUND_CRASHED': return `Round ${event.round_number} crashed at ${event.crash_point}`
    case 'ROUND_SETTLED': return `Round ${event.round_number} settled`
    case 'BET_PLACED': return `Public bet ${event.bet_id} placed · ${event.amount}`
    case 'BET_CANCELLED': return `Public bet ${event.bet_id} cancelled · ${event.amount}`
    case 'BET_CASHED_OUT': return `Public bet ${event.bet_id} cashed out · ${event.multiplier}× · ${event.payout}`
    case 'COUNTDOWN':
    case 'MULTIPLIER_UPDATE':
      return null
  }
}

function LiveMultiplier() {
  const multiplier = useRealtimeStore(state => state.multiplier)
  return <strong className="mt-1 block type-stat tabular-nums" aria-live="off">
    {multiplier ? `${multiplier}×` : '—'}
  </strong>
}

function LiveCountdown() {
  const countdown = useRealtimeStore(state => state.countdown)
  return <strong className="mt-1 block type-stat tabular-nums">
    {countdown == null ? '—' : `${countdown}s`}
  </strong>
}

export default function RealtimeMonitor({
  syncSnapshot,
  showBetsLink,
}: {
  syncSnapshot: (signal: AbortSignal) => Promise<GameSnapshot>
  showBetsLink: boolean
}) {
  useStream(syncSnapshot)
  return <StreamPanel showBetsLink={showBetsLink}/>
}

function EventClock() {
  const last = useRealtimeStore(s => s.lastEvent)
  return <span>Last event · {last ? new Date(last).toLocaleTimeString() : 'Waiting'}</span>
}

export function StreamPanel({ showBetsLink }: { showBetsLink: boolean }) {
  const last = useRealtimeStore(s => s.lastSnapshot)
  const connection = useRealtimeStore(state => state.connection)
  const recovery = useRealtimeStore(state => state.recovery)
  const recoveryError = useRealtimeStore(state => state.recoveryError)
  const invalidEvents = useRealtimeStore(state => state.invalidEvents)
  const phaseEvent = useRealtimeStore(state => state.phaseEvent)
  const phase = useRealtimeStore(state => state.phase)
  const runningRound = useRealtimeStore(state => state.runningRound)
  const upcomingRound = useRealtimeStore(state => state.upcomingRound)
  const activity = useRealtimeStore(state => state.activity)
  return <Card className="gap-3 border-primary/20 p-4" aria-label="Realtime game monitoring">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Radio className="size-4 text-chart-1" aria-hidden/>
        <h3 className="type-title">Realtime monitoring</h3>
        <span className="rounded-full border px-2 py-1 text-xs" role="status" aria-label="Realtime connection">
          {connectionLabels[connection]}
        </span>
      </div>
      {showBetsLink && <Link className="text-sm text-link underline-offset-4 hover:underline" to="/betting/bets">
        Authorized bet report
      </Link>}
    </div>
    <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
      {connection !== 'connected' ? 'Waiting for the realtime connection.' : recovery === 'syncing' ? 'Synchronizing the current-round snapshot…'
        : recovery === 'error' ? recoveryError
          : recovery === 'ready' ? 'Game state synchronized with the API Gateway.'
            : 'Waiting for the realtime connection.'}
    </p>
    {recovery === 'error' && <Button variant="outline" onClick={() => realtimeConnection.requestSnapshot()}>
      <RefreshCw/>Retry synchronization
    </Button>}
    <div className="flex flex-wrap gap-4 type-caption text-muted-foreground">
      <EventClock/><span>Snapshot · {last ? new Date(last).toLocaleString() : 'Waiting'}</span>
    </div>
    {connection !== 'connected' || recovery !== 'ready' ? <p>Stale data · Live values paused</p> : <>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <div className="rounded-lg border bg-elevated p-3">
        <span className="type-caption text-muted-foreground">{runningRound && ['SETTLED','CRASHED'].includes(runningRound.status) ? 'Last multiplier' : 'Live multiplier'}</span>
        <LiveMultiplier/>
      </div>
      <div className="rounded-lg border bg-elevated p-3">
        <span className="type-caption text-muted-foreground">Betting countdown</span>
        <LiveCountdown/>
      </div>
      <div className="rounded-lg border bg-elevated p-3">
        <span className="type-caption text-muted-foreground">Current round</span>
        <strong className="mt-1 block type-stat tabular-nums">
          {runningRound ? `${runningRound.round_number} · ${runningRound.status}` : phase ?? '—'}
        </strong>
      </div>
      <div className="rounded-lg border bg-elevated p-3">
        <span className="type-caption text-muted-foreground">Upcoming round</span>
        <strong className="mt-1 block type-stat tabular-nums">
          {upcomingRound ? `${upcomingRound.round_number} · ${upcomingRound.status}` : '—'}
        </strong>
      </div>
      <div className="rounded-lg border bg-elevated p-3">
        <span className="type-caption text-muted-foreground">Latest round event</span>
        <strong className="mt-1 block break-words text-sm">
          {phaseEvent ? `${phaseEvent.type.replaceAll('_', ' ')} · #${phaseEvent.round_number}` : '—'}
        </strong>
      </div>
    </div>
    {activity.length > 0 && <div>
      <h4 className="type-caption text-muted-foreground">Recent public activity</h4>
      <ul className="mt-2 grid gap-1 text-sm">
        {activity.slice(0, 5).map(event => {
          const text = activityText(event)
          return text && <li key={`${event.type}:${event.round_id}:${event.timestamp}:${'bet_id' in event ? event.bet_id : ''}`}
            className="flex flex-wrap justify-between gap-x-3">
            <span>{text}</span><time className="text-muted-foreground">{new Date(event.timestamp).toLocaleTimeString()}</time>
          </li>
        })}
      </ul>
    </div>}
    </>}
    {invalidEvents > 0 && <p className="text-xs text-muted-foreground">
      Ignored {invalidEvents} invalid realtime message{invalidEvents === 1 ? '' : 's'}.
    </p>}
  </Card>
}
