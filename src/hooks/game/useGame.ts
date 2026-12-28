import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useActivity } from '@/hooks/auth/useActivity'
import * as api from '@/services/api/game.service'

export function useCompleted() {
  return useQuery({ queryKey: ['game','completed'], queryFn: ({ signal }) => api.readCompleted(signal),
    staleTime: 10000, retry: false })
}

export function useHistory(params: object) {
  return useQuery({ queryKey: ['game','history',params], queryFn: ({ signal }) => api.readHistory(params, signal),
    staleTime: 10000, retry: false })
}

export function useDetail(id: string) {
  return useQuery({ queryKey: ['game','detail',id], queryFn: ({ signal }) => api.readDetail(id, signal),
    enabled: api.validId(id), retry: false })
}

export function usePublicRound(id: string) {
  return useQuery({ queryKey: ['game','round',id], queryFn: ({ signal }) => api.readRound(id, signal),
    enabled: api.validId(id), retry: false })
}

export function useEvidence(id: string, settled: boolean) {
  return useQuery({ queryKey: ['game','fairness',id], queryFn: ({ signal }) => api.readEvidence(id, signal),
    enabled: settled && api.validId(id), retry: false })
}

export function useVerification(id: string) {
  return useQuery({ queryKey: ['game','verification',id], queryFn: ({ signal }) => api.verify(id, signal),
    enabled: false, retry: false, gcTime: 0 })
}

export function useProbe(kind: 'health' | 'ready', interval: number, service: 'game' | 'betting') {
  const active = useActivity()
  const client = useQueryClient()
  const queryKey = [service,kind]
  return useQuery({ queryKey, queryFn: async ({ signal }) => {
    const response = await api.probe(kind, signal, service)
    const previous = client.getQueryData<{ lastSuccess?: number }>(queryKey)
    return { ...response, lastSuccess: response.ok ? response.checked : previous?.lastSuccess }
  },
    refetchInterval: active && interval ? interval : false, retry: false })
}
