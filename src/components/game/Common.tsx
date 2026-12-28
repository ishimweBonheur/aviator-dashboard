import { useNavigate } from 'react-router-dom'
import { Copy, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/services/api/ApiError'

export function Heading({ title, refresh, busy }: { title: string; refresh?: () => void; busy?: boolean }) {
  return <div className="flex flex-wrap items-center justify-between gap-3">
    <h2 className="type-page">{title}</h2>
    {refresh && <Button variant="outline" disabled={busy} onClick={refresh}><RefreshCw/>{busy ? 'Refreshing…' : 'Refresh'}</Button>}
  </div>
}

export function Pending({ error }: { error?: Error | null }) {
  if (!error) return <div role="status" className="animate-pulse rounded-lg bg-muted p-6">Loading…</div>
  return <p role="alert" className="rounded-lg border bg-card p-4">{error instanceof ApiError
    ? error.status === 404 ? 'Round not found.' : error.status === 409 ? 'Verification evidence is incomplete.'
      : error.message : 'Invalid response from the service.'}</p>
}

export function CopyValue({ value, label }: { value: string; label: string }) {
  return <Button variant="ghost" size="icon" aria-label={'Copy ' + label} onClick={async () => {
    try { await navigator.clipboard.writeText(value); toast.success('Copied') }
    catch { toast.error('Copy unavailable. Select the value manually.') }
  }}><Copy/></Button>
}

export function Lookup({ fairness = false }: { fairness?: boolean }) {
  const navigate = useNavigate()
  return <form className="flex flex-wrap items-center gap-2" onSubmit={event => {
    event.preventDefault()
    const id = new FormData(event.currentTarget).get('id')
    navigate((fairness ? '/game/fairness?id=' : '/game/rounds/') + id)
  }}>
    <input className="game-field" name="id" aria-label="Round ID" inputMode="numeric" required pattern="[1-9][0-9]{0,15}" placeholder="Round ID"/>
    <Button>{fairness ? 'Inspect round' : 'Open round'}</Button>
  </form>
}
