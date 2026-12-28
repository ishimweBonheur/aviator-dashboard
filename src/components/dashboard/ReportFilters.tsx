import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Page } from '@/types/navigation.types'

export default function ReportFilters({ page, apply }: {
  page: Page; apply: (filters: Record<string, string>) => void
}) {
  if (page.pagination !== 'page' && page.resource !== 'analytics') return null
  const extra = page.resource === 'analytics' ? [] : page.resource === 'audit-logs'
    ? ['admin_id', 'user_id', 'action'] : page.resource === 'rounds' ? ['status']
    : page.resource.includes('bet') || page.resource === 'auto-cashouts' ? ['user_id', 'round_id', 'status']
    : page.resource === 'wallet-transactions' ? ['user_id', 'type', 'reference'] : ['user_id', 'status']
  return <form className="flex flex-wrap items-end gap-3" onReset={() => apply({})}
    onSubmit={event => {
      event.preventDefault()
      const values: Record<string, string> = {}
      for (const [key, raw] of new FormData(event.currentTarget)) {
        const value = String(raw).trim()
        if (value) values[key] = ['from','to'].includes(key) ? new Date(value).toISOString() : value
      }
      apply(values)
    }}>
    {[...extra, 'from', 'to'].map(key => {
      const date = key === 'from' || key === 'to'
      return <label key={key} className="grid max-w-full gap-1 capitalize">
        {key.replace('_', ' ')}{key === 'to' && ' (exclusive)'}
        <Input className="w-auto max-w-full bg-input-background" type={date ? 'datetime-local' : 'text'}
          name={key} size={14} pattern={key.endsWith('_id') ? '[1-9][0-9]*' : undefined}/>
      </label>
    })}
    <Button type="submit">Apply filters</Button><Button type="reset" variant="outline">Clear</Button>
  </form>
}
