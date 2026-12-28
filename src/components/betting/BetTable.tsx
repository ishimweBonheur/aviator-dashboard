import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { useAccount } from '@/hooks/auth/useSession'
import SortableTable from '@/components/dashboard/SortableTable'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { minorUnits, rwf, statusLabel } from '@/utils/betting.utils'
import { stamp } from '@/utils/game.utils'
import type { Bet, Resource } from '@/schemas/betting.schema'

function Status({ value }: { value: Bet['status'] }) {
  const style = value === 'CASHED_OUT' ? 'text-success-text' : value === 'ACTIVE' ? 'text-link' : 'text-muted-foreground'
  return <span className={'inline-block rounded-full bg-muted px-2 py-1 type-badge ' + style}>{statusLabel(value)}</span>
}

function LocalTime({ value }: { value?: string | null }) {
  if (!value) return <>—</>
  const date = new Date(value)
  return <time dateTime={value}>{date.toLocaleDateString()}<span className="block type-caption text-muted-foreground">{date.toLocaleTimeString()}</span></time>
}

const multiple = (value?: string | null) => value ? value + '×' : '—'
function columns(resource: Resource, open: (id: number) => void): ColumnDef<Bet>[] {
  const list: ColumnDef<Bet>[] = [
    { accessorKey: 'id', header: 'Bet ID', enableHiding: false, cell: ({ row }) =>
      <button className="type-id text-link underline" onClick={() => open(row.original.id)}>#{row.original.id}</button> },
    { accessorKey: 'user_id', header: 'Player ID', cell: ({ row }) => <span className="type-id">{row.original.user_id}</span> },
    { accessorKey: 'round_id', header: 'Round ID' },
    { accessorKey: 'bet_number', header: 'Panel' },
    { header: 'Stake', accessorFn: row => minorUnits(row.amount), cell: ({ row }) => rwf(row.original.amount) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Status value={row.original.status}/> },
  ]
  if (resource !== 'bets') list.push({
    header: 'Target', accessorFn: r => r.auto_cashout_multiplier ? Number(r.auto_cashout_multiplier) : undefined,
    cell: ({ row }) => multiple(row.original.auto_cashout_multiplier),
  })
  if (resource !== 'auto-bets') list.push({
    header: 'Cashout ×', accessorFn: r => r.cashout_multiplier ? Number(r.cashout_multiplier) : undefined,
    cell: ({ row }) => multiple(row.original.cashout_multiplier),
  }, {
    header: 'Payout', accessorFn: r => r.payout === undefined ? undefined : minorUnits(r.payout),
    cell: ({ row }) => row.original.payout === undefined ? '—' : rwf(row.original.payout),
  })
  list.push({ header: 'Placed', accessorFn: r => Date.parse(r.placed_at), cell: ({ row }) => <LocalTime value={row.original.placed_at}/> })
  if (resource !== 'auto-bets') list.push({ header: 'Cashed out', accessorFn: r => r.cashed_out_at ? Date.parse(r.cashed_out_at) : undefined,
    cell: ({ row }) => <LocalTime value={row.original.cashed_out_at}/> })
  return list
}

function Details({ row }: { row: Bet }) {
  const canOpen = useAccount().permissions.includes('rounds.view')
  const fields = {
    Player: row.username, 'Player ID': row.user_id, Panel: row.bet_number, Stake: rwf(row.amount),
    'Configured target': row.auto_cashout_multiplier === undefined ? undefined : multiple(row.auto_cashout_multiplier),
    'Recorded cashout': row.cashout_multiplier === undefined ? undefined : multiple(row.cashout_multiplier),
    'Cashout source': row.cashout_source, 'Recorded payout': row.payout === undefined ? undefined : rwf(row.payout),
    Placed: stamp(row.placed_at), 'Cashed out': row.cashed_out_at && stamp(row.cashed_out_at),
  }
  return <SheetContent className="w-full overflow-y-auto sm:max-w-md">
    <SheetHeader>
      <SheetTitle>Bet #{row.id}</SheetTitle>
      <SheetDescription>Read-only transaction record</SheetDescription>
    </SheetHeader>
    <dl className="divide-y px-5">
      <div className="flex items-center justify-between py-3"><dt>Status</dt><dd><Status value={row.status}/></dd></div>
      <div className="flex justify-between py-3"><dt>Round</dt><dd>{canOpen ?
        <Link className="type-id text-link underline" to={'/game/rounds/' + row.round_id}>#{row.round_id}</Link> : row.round_id}</dd></div>
      {Object.entries(fields).map(([key,value]) => value != null && <div key={key} className="flex justify-between gap-4 py-3">
        <dt className="shrink-0 text-muted-foreground">{key}</dt><dd className="break-all text-right tabular-nums">{value}</dd>
      </div>)}
    </dl>
  </SheetContent>
}

export default function BetTable({ rows, resource }: { rows: Bet[]; resource: Resource }) {
  const [id,setId] = useState<number>()
  const selected = rows.find(row => row.id === id)
  const defs = useMemo(() => columns(resource,setId),[resource])
  return <>
    <SortableTable rows={rows} columns={defs} onOpen={row => setId(row.id)}/>
    <Sheet open={!!selected} onOpenChange={value => { if (!value) setId(undefined) }}>
      {selected && <Details row={selected}/>}
    </Sheet>
  </>
}
