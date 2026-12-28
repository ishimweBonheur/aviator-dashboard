import { useNavigate, Link } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import SortableTable from '@/components/dashboard/SortableTable'
import type { Round } from '@/schemas/game.schema'
import { stamp, duration } from '@/utils/game.utils'

const columns: ColumnDef<Round>[] = [
  { accessorKey: 'id', header: 'Round ID', enableHiding: false,
    cell: ({ row }) => <Link className="type-id text-link underline" to={'/game/rounds/' + row.original.id}>#{row.original.id}</Link> },
  { accessorKey: 'status', header: 'Status', cell: ({ row }) =>
    <span className="rounded-full bg-muted px-2 py-1 type-badge">{row.original.status.replaceAll('_',' ')}</span> },
  { header: 'Crash', accessorFn: row => row.crash_point ? Number(row.crash_point) : undefined,
    cell: ({ row }) => row.original.crash_point ? row.original.crash_point + '×' : '—' },
  ...(['created_at','started_at','ended_at'] as const).map((key,i) => ({
    header: ['Created','Started','Crashed'][i], accessorFn: (row: Round) => row[key] ? Date.parse(row[key]) : undefined,
    cell: ({ row }: { row: { original: Round } }) => stamp(row.original[key]),
  })),
  { header: 'Duration', accessorFn: row => row.started_at && row.ended_at ? Date.parse(row.ended_at) - Date.parse(row.started_at) : undefined,
    cell: ({ row }) => duration(row.original.started_at,row.original.ended_at) },
]

export default function GameRoundsTable({ rows }: { rows: Round[] }) {
  const navigate = useNavigate()
  return <SortableTable rows={rows} columns={columns} onOpen={row => navigate('/game/rounds/' + row.id)}/>
}
