import { useQuery } from '@tanstack/react-query'
import { currentUser } from '@/services/auth/auth.service'
import { useAuthStore } from '@/stores/auth.store'

export function useSession() {
  const token = useAuthStore(state => state.token)
  return useQuery({
    queryKey: ['session'],
    queryFn: currentUser,
    enabled: !!token,
    staleTime: 30000,
    refetchInterval: 60000,
    retry: false,
  })
}

export function useAccount() {
  const { data } = useSession()
  if (!data) throw new Error('Account requires an authenticated route')
  return data
}
