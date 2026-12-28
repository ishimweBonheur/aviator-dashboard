import { useState } from 'react'
import { Activity, Server } from 'lucide-react'
import { useProbe } from '@/hooks/game/useGame'
import { stamp } from '@/utils/game.utils'
import { Heading } from '@/components/game/Common'
import { Card } from '@/components/ui/card'
import { ApiError } from '@/services/api/ApiError'

function Check({ title, query }: { title: string; query: ReturnType<typeof useProbe> }) {
  const Icon = title === 'Health' ? Activity : Server
  const state = query.isPaused ? 'Unavailable' : query.isFetching ? 'Checking…' : query.isError ?
    query.error instanceof ApiError ? 'Unavailable' : 'Unknown' :
    query.data?.ok ? title === 'Health' ? 'Healthy' : 'Ready' : 'Not ready'
  return <Card className="game-panel">
    <h3 className="flex items-center gap-2"><Icon size={18}/>{title}</h3>
    <strong role="status" className={'type-stat ' + (query.isSuccess && query.data.ok && !query.isFetching ? 'text-success-text' : '')}>{state}</strong>
    <p>Last check · {stamp(Math.max(query.dataUpdatedAt,query.errorUpdatedAt))}</p>
    {query.data && <p className="type-description">Last response · {query.data.ms} ms from this browser</p>}
    {query.data?.lastSuccess && <p className="type-description">Last successful check · {stamp(query.data.lastSuccess)}</p>}
  </Card>
}

export default function ServiceMonitor({ service }: { service: 'game' | 'betting' }) {
  const [interval,setIntervalMs] = useState(10000)
  const health = useProbe('health',interval,service)
  const ready = useProbe('ready',interval,service)
  const busy = health.isFetching || ready.isFetching
  const summary = health.isPaused || ready.isPaused ? 'Unavailable' : busy ? 'Checking…' : health.isError || ready.isError ?
    (health.error ?? ready.error) instanceof ApiError ? 'Unavailable' : 'Unknown'
    : health.data?.ok && ready.data?.ok ? 'Healthy' : 'Degraded'
  return <div className="space-y-4">
    <Heading title={service === 'game' ? 'Game Service' : 'Betting Service'} busy={busy} refresh={() => { void health.refetch(); void ready.refetch() }}/>
    <Card className="game-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3>Last observed state · {summary}</h3>
        <label>Check interval <select className="game-field" value={interval} onChange={e => setIntervalMs(Number(e.target.value))}>
          <option value={0}>Manual</option>{[5,10,15].map(n => <option key={n} value={n*1000}>{n} seconds</option>)}
        </select></label>
      </div>
      <p className="type-description text-muted-foreground">Checks run through the gateway and pause during inactivity or while this tab is hidden.</p>
    </Card>
    <div className="grid gap-4 lg:grid-cols-2"><Check title="Health" query={health}/><Check title="Readiness" query={ready}/></div>
    <Card className="game-panel"><h3>Historical synchronization</h3>
      <p>{service === 'game' ? 'Readiness includes broker access, consumer health and projection checks.' : 'Readiness checks the reporting data against the source and checks Game Service availability.'} Separate consumer lag, outbox and checkpoint metrics are unavailable.</p>
    </Card>
  </div>
}
