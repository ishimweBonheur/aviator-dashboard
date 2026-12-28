import { Link, useSearchParams } from 'react-router-dom'
import { CircleCheck, CircleX, Info } from 'lucide-react'
import { usePublicRound, useEvidence, useVerification } from '@/hooks/game/useGame'
import { validId } from '@/services/api/game.service'
import { CopyValue, Heading, Lookup, Pending } from '@/components/game/Common'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

function Verification({ id }: { id: string }) {
  const query = useVerification(id)
  const result = query.data
  const status = query.isFetching ? 'Verification in progress' : query.isError ? 'Verification unavailable'
    : !result ? 'Not verified' : result.verified ? 'Verified' : 'Verification failed'
  const Icon = status === 'Verified' ? CircleCheck : status === 'Verification failed' ? CircleX : Info
  return <Card className="game-panel">
    <h3>Backend verification</h3>
    <p role="status" className={'flex items-center gap-2 type-title ' + (status === 'Verified' ? 'text-success-text'
      : status === 'Verification failed' ? 'text-error' : '')}><Icon size={18}/>{status}</p>
    {query.error ? <Pending error={query.error}/> : !query.isFetching && result && <p>{result.message}</p>}
    <Button disabled={query.isFetching} onClick={() => query.refetch()}>Verify round</Button>
    <p className="type-description text-muted-foreground">This check covers one published round. It does not independently audit the platform.</p>
  </Card>
}

function Evidence({ id }: { id: string }) {
  const detail = usePublicRound(id)
  const settled = detail.data?.status === 'SETTLED' && !detail.isError
  const evidence = useEvidence(id,settled)
  const row = evidence.data
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link to={'/game/rounds/' + id} className="text-link">Round #{id} · View details</Link>
      <Button variant="outline" disabled={detail.isFetching || evidence.isFetching}
        onClick={() => settled ? evidence.refetch() : detail.refetch()}>Refresh</Button>
    </div>
    {detail.isError || !detail.data ? <Pending error={detail.error}/> :
      !settled ? <p role="status">Verification unavailable until settlement.</p> :
      evidence.isError || !row ? <Pending error={evidence.error}/> :
      <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <Card className="game-panel">
          <h3>Published evidence</h3>
          <dl className="divide-y">
            {Object.entries({ 'Round ID': id, 'Commitment hash': row.server_seed_hash, 'Published server seed': row.server_seed,
              'Client seed': row.client_seed, Nonce: row.nonce, 'Crash multiplier (×)': row.crash_point }).map(([label,value]) =>
              value != null && <div key={label} className="py-2"><dt className="type-caption text-muted-foreground">{label}</dt>
                <dd className="flex items-center justify-between gap-2 type-id"><span className="break-all">{value}</span>
                  <CopyValue value={String(value)} label={label}/></dd></div>)}
          </dl>
        </Card>
        <Verification id={id}/>
      </div>}
  </>
}

export default function GameFairnessPage() {
  const [search] = useSearchParams()
  const id = search.get('id')
  return <div className="space-y-4">
    <Heading title="Game Fairness"/>
    <Card className="game-panel"><p>Inspect a settled round using its public round ID.</p><Lookup fairness/></Card>
    {id !== null && (validId(id) ? <Evidence key={id} id={id}/> : <p role="alert">Invalid round ID.</p>)}
  </div>
}
