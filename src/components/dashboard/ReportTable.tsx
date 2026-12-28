import RecordActions from '@/components/dashboard/RecordActions'
import { Table, TableBody, TableRow, TableCell, TableHead, TableHeader } from '@/components/ui/table'

const fields = [
  'id', 'actor_user_id', 'target_user_id', 'role_id', 'request_id', 'day', 'round_number', 'round_id', 'username', 'user_id', 'first_name', 'last_name',
  'email', 'role', 'name', 'category', 'code', 'description', 'version', 'admin_username',
  'admin_id', 'action', 'type', 'status', 'amount', 'provider', 'reference', 'provider_reference',
  'auto_cashout_multiplier', 'cashout_source', 'cashout_multiplier', 'crash_point', 'payout', 'balance_before', 'balance_after',
  'wagered', 'payouts', 'ggr', 'rtp_percent', 'deposits', 'withdrawals', 'bet_count',
  'active_players', 'created_at', 'placed_at', 'ended_at',
]

export default function ReportTable({ items, resource }: { resource: string; items: Record<string, unknown>[] }) {
  const actions = ['users', 'staff', 'roles', 'rounds', 'permissions/audit', 'audit-logs'].includes(resource)
  const columns = fields.filter(field => items.some(item => Object.hasOwn(item, field)))
  if (!items.length) return <p className="p-5 text-muted-foreground">No records found.</p>
  return <Table>
    <TableHeader><TableRow>{actions && <TableHead className="px-4">Actions</TableHead>}{columns.map(field =>
      <TableHead key={field} className="px-4 capitalize">{field.replaceAll('_', ' ')}</TableHead>
    )}</TableRow></TableHeader>
    <TableBody>{items.map((item, index) =>
      <TableRow key={String(item.id ?? item.day ?? index)}>
        {actions && <TableCell className="px-4"><RecordActions resource={resource} item={item}/></TableCell>}
        {columns.map(field => <TableCell key={field} className="px-4 py-3">
          {String(item[field] ?? '—')}
        </TableCell>)}
      </TableRow>
    )}</TableBody>
  </Table>
}
