import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAccount } from '@/hooks/auth/useSession'
import { changeAccount } from '@/services/api/management.service'
import { ApiError } from '@/services/api/ApiError'
import type { AccountChange } from '@/types/management.types'

export default function AccountActions({ id, role, status }: { id: number; role: string; status: string }) {
  const user = useAccount()
  const can = (permission: string) => user.permissions.includes(permission)
  const client = useQueryClient()
  const [reference, setReference] = useState(() => crypto.randomUUID())
  const [validation, setValidation] = useState('')
  const action = useMutation({
    mutationFn: (change: AccountChange) => changeAccount(id, change),
    onSuccess: () => {
      setReference(crypto.randomUUID())
      void client.invalidateQueries({ queryKey: ['admin'] })
    },
  })
  const retry = action.isError && 'direction' in action.variables && action.error instanceof ApiError &&
    (action.error.status === 0 || action.error.status >= 500) ? action.variables : null
  function submit(change: AccountChange) {
    setValidation('')
    if ('reason' in change) {
      const length = new TextEncoder().encode(change.reason).length
      if (length < 3 || length > 500) return setValidation('Enter a reason of 3–500 bytes.')
    }
    if ('amount' in change && !/[1-9]/.test(change.amount)) return setValidation('Enter a positive amount.')
    const description = 'role' in change ? 'Assign ' + change.role : 'status' in change
      ? 'Set status to ' + change.status : change.direction + ' ' + change.amount + ' · ' + change.reference
    if (window.confirm(description + ' for account #' + id + '?')) action.mutate(change)
  }
  const player = role === 'USER'
  const roles = ['USER','OPERATOR','MANAGER','ADMIN']
  const statuses = ['ACTIVE','SUSPENDED','BLOCKED']
  return <div className="grid gap-5">
    {validation && <p role="alert">{validation}</p>}
    {action.isSuccess && <p role="status" className="text-success-text">Change saved.</p>}
    {action.isError && <p role="alert">{retry ? 'Outcome unknown. Check transactions before retrying with the same reference.' :
      'Change rejected. Check the details and your permissions.'}</p>}
    {retry && <Button onClick={() => submit(retry)}>Retry same adjustment</Button>}
    <fieldset disabled={action.isPending || !!retry} className="grid gap-5">
      {can('roles.assign') && user.role === 'ADMIN' && user.id !== id && status === 'ACTIVE' &&
        <form className="grid gap-2" onSubmit={event => {
          event.preventDefault()
          submit({ role: String(new FormData(event.currentTarget).get('role')) })
        }}>
          <label>New role<select required name="role" className="mt-2 w-full rounded-md border p-2" defaultValue="">
            <option value="" disabled>Select role</option>
            {roles.filter(r => r !== role).map(r => <option key={r}>{r}</option>)}
          </select></label>
          <Button>Change role</Button>
        </form>}
      {player && can('players.suspend') && <form className="grid gap-2" onSubmit={event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        submit({ status: String(form.get('status')), reason: String(form.get('reason')).trim() })
      }}>
        <label>Player status<select required name="status" className="mt-2 w-full rounded-md border p-2" defaultValue="">
          <option value="" disabled>Select status</option>
          {statuses.filter(s => s !== status).map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>Reason<Input required name="reason" minLength={3} maxLength={500}/></label>
        <Button>Update status</Button>
      </form>}
      {player && user.role === 'ADMIN' && can('wallet.adjust') && <form key={reference} className="grid gap-2" onSubmit={event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        submit({ direction: String(form.get('direction')), amount: String(form.get('amount')),
          reason: String(form.get('reason')).trim(), reference })
      }}>
        <h3>Wallet adjustment</h3>
        <label>Direction<select name="direction" className="mt-2 w-full rounded-md border p-2">
          <option value="CREDIT">Credit</option><option value="DEBIT">Debit</option>
        </select></label>
        <label>Amount<Input inputMode="decimal" name="amount" required pattern="[0-9]{1,16}([.][0-9]{1,2})?"/></label>
        <label>Adjustment reason<Input name="reason" required minLength={3} maxLength={500}/></label>
        <code className="break-all">{reference}</code>
        <Button>Adjust wallet</Button>
      </form>}
    </fieldset>
  </div>
}
