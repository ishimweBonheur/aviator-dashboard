import { useActivity } from '@/hooks/auth/useActivity'
import { useQuery } from '@tanstack/react-query'
import { loadReport } from '@/services/api/admin.service'
import type { Page } from '@/types/navigation.types'

export function useReport(page: Page, position: number, filters: Record<string, string>) {
  const active = useActivity()
  return useQuery({
    queryKey: ['admin', page.resource, position, filters],
    queryFn: ({ signal }) => loadReport(page, position, filters, signal),
    refetchInterval: !active ? false : page.resource.startsWith('game/') ? 5000 : page.resource === 'overview' ? 30000 : false,
  })
}
