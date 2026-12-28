import type { Account } from '@/types/auth.types'

export function permissionsFor(user: Pick<Account, 'permissions' | 'role'>) {
  const hasPermission = (code: string) => user.permissions.includes(code)
  return {
    hasPermission,
    hasAnyPermission: (codes: string[]) => codes.some(hasPermission),
    hasAllPermissions: (codes: string[]) => codes.every(hasPermission),
    hasRole: (role: string) => user.role === role,
  }
}
