import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listSessions } from '@/services/auth/auth.service'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import LogoutAllDialog from '@/components/auth/LogoutAllDialog'

const date = (iso: string) => new Date(iso).toLocaleString()

export default function SessionsPage() {
  const [confirm, setConfirm] = useState(false)
  const { data, isError, refetch, isFetching } = useQuery({ queryKey: ['devices'], queryFn: listSessions })
  return <Card className="gap-4 overflow-hidden py-5">
    <div className="flex flex-wrap items-center justify-between gap-3 px-5">
      <h2>Active sessions</h2>
      <Button variant="outline" onClick={() => setConfirm(true)}>Sign out from all devices</Button>
    </div>
    {isError ? <div role="alert" className="px-5">Unable to load sessions. <Button disabled={isFetching} onClick={() => refetch()}>Retry</Button></div>
      : !data ? <p role="status" className="px-5">Loading sessions…</p>
      : !data.length ? <p className="px-5">No active sessions found.</p>
      : <Table>
        <TableHeader><TableRow>
          {['Device', 'Browser', 'Created', 'Last activity', 'Expires', 'Idle deadline', 'Remember me'].map(text =>
            <TableHead key={text} className="px-4">{text}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>{data.map(session => <TableRow key={session.id} className={session.current ? 'bg-brand-muted' : ''}>
          <TableCell className="px-4">{session.device} {session.current && <Badge>Current</Badge>}</TableCell>
          <TableCell>{session.browser}</TableCell>
          <TableCell>{date(session.created_at)}</TableCell>
          <TableCell>{date(session.last_activity_at)}</TableCell>
          <TableCell>{date(session.expires_at)}</TableCell>
          <TableCell>{date(session.idle_expires_at)}</TableCell>
          <TableCell>{session.remember_me ? 'Yes' : 'No'}</TableCell>
        </TableRow>)}</TableBody>
      </Table>}
    <LogoutAllDialog open={confirm} onOpenChange={setConfirm}/>
  </Card>
}
