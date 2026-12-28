import { useAuthStore } from '@/stores/auth.store'
import { permissionsFor } from '@/utils/permissions'

export function useAccount() {
  const user = useAuthStore(state => state.grant?.user)
  if (!user) throw new Error('Account requires an authenticated route')
  return user
}

export function usePermissions() {
  return permissionsFor(useAccount())
}
