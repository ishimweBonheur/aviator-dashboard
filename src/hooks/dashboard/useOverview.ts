import { useActivity } from '@/hooks/auth/useActivity'
import { useQuery } from '@tanstack/react-query'
import { useAccount } from '@/hooks/auth/useSession'
import { period, readOverview, readPeriod, readRecent } from '@/services/reports/overview.service'

export function useOverview(days: number) {
  const { permissions } = useAccount()
  const active = useActivity()
  const reports = permissions.includes('reports.view')
  const review = permissions.includes('payments.review')
  const end = Date.parse(new Date().toISOString().slice(0,10)) + 86400000
  const previousEnd = end - days * 86400000
  const labels = period(end, days).map(day => new Date(day).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC',
  }))
  const overview = useQuery({
    queryKey: ['admin','overview','live'], queryFn: readOverview, refetchInterval: active ? 30000 : false,
  })
  const current = useQuery({
    queryKey: ['admin','analytics',end,days], enabled: reports, refetchInterval: active ? 30000 : false,
    queryFn: ({ signal }) => readPeriod(end, days, signal),
  })
  const previous = useQuery({
    queryKey: ['admin','analytics',previousEnd,days], enabled: reports, staleTime: 300000,
    queryFn: ({ signal }) => readPeriod(previousEnd, days, signal),
  })
  const recent = useQuery({
    queryKey: ['admin','wallet-transactions','latest'], enabled: review, refetchInterval: active ? 30000 : false, queryFn: readRecent,
  })
  return { overview, current, previous, recent, labels, reports, review }
}
