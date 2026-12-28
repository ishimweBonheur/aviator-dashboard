import { useQuery } from '@tanstack/react-query'
import { readBets, type BetParams } from '@/services/api/betting.service'
import type { Resource } from '@/schemas/betting.schema'

export function useBets(resource: Resource, params: BetParams) {
  return useQuery({
    queryKey: ['betting','reports',resource,params],
    queryFn: ({ signal }) => readBets(resource,params,signal),
    staleTime: 15000, retry: false,
  })
}
