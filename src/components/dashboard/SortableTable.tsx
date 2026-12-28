import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export default function SortableTable<T extends { id: number }>({ rows, columns, onOpen }: {
  rows: T[]
  columns: ColumnDef<T>[]
  onOpen: (row: T) => void
}) {
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(), manualPagination: true })
  return <>
    <div className="flex flex-wrap justify-between gap-3 type-caption">
      <span>Default order by descending ID · Sorting applies to this page only</span>
      <details><summary className="cursor-pointer text-link">Columns</summary>
        {table.getAllLeafColumns().filter(c => c.getCanHide()).map(c =>
          <label className="block py-1" key={c.id}><input type="checkbox" checked={c.getIsVisible()} onChange={c.getToggleVisibilityHandler()}/> {String(c.columnDef.header)}</label>)}
      </details>
    </div>
    <Table>
      <TableHeader>{table.getHeaderGroups().map(group => <TableRow key={group.id}>
        {group.headers.map(({ column: c }) => <TableHead key={c.id} aria-sort={c.getIsSorted() === 'asc' ? 'ascending' : c.getIsSorted() ? 'descending' : 'none'}>
          <button onClick={c.getToggleSortingHandler()}>{String(c.columnDef.header)} {c.getIsSorted() === 'asc' ? '↑' : c.getIsSorted() ? '↓' : '↕'}</button>
        </TableHead>)}
      </TableRow>)}</TableHeader>
      <TableBody>{table.getRowModel().rows.map(row => <TableRow className="cursor-pointer" key={row.original.id}
        onClick={event => { if (!(event.target as HTMLElement).closest('a,button')) onOpen(row.original) }}>
        {row.getVisibleCells().map(cell => <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</TableCell>)}
      </TableRow>)}</TableBody>
    </Table>
  </>
}
