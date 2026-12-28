import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { loadReport } from '@/services/api/admin.service'
import { ApiError } from '@/services/api/ApiError'
import type { Page } from '@/types/navigation.types'

export function useReport(page: Page, position: number, filters: Record<string, string>) {
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['admin', page.resource, position, filters],
    queryFn: ({ signal }) => loadReport(page, position, filters, signal),
    refetchInterval: page.resource.startsWith('game/') ? 5000 : page.resource === 'overview' ? 30000 : false,
  })
  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 403) {
      void client.invalidateQueries({ queryKey: ['session'] })
    }
  }, [client, query.error])
  return query
}
