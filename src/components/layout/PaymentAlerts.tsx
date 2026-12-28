import { useActivity } from '@/hooks/auth/useActivity'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { readPending } from '@/services/reports/overview.service'
import { useAccount } from '@/hooks/auth/useSession'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuItem } from '@/components/ui/dropdown-menu'

export default function PaymentAlerts() {
  const { permissions } = useAccount()
  const active = useActivity()
  const enabled = permissions.includes('payments.summary')
  const { data, isError } = useQuery({
    queryKey: ['admin','payments/summary','pending'], enabled, queryFn: readPending, refetchInterval: active ? 60000 : false,
  })
  if (!enabled) return null
  const count = data ? data.deposits + data.withdrawals : 0
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button className="relative" size="icon" variant="ghost" aria-label="Pending payments">
        <Bell className="size-5"/>
        {count > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">
          {count > 99 ? '99+' : count}
        </span>}
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuLabel>Pending payments</DropdownMenuLabel>
      {data ? <DropdownMenuItem asChild><Link to="/payments/summary">
        {data.deposits} deposits · {data.withdrawals} withdrawals
      </Link></DropdownMenuItem> : <p className="p-2">{isError ? 'Summary unavailable' : 'Loading…'}</p>}
    </DropdownMenuContent>
  </DropdownMenu>
}
