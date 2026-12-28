import type { ReactNode } from 'react'
import { usePermissions } from '@/hooks/auth/useSession'

export default function PermissionGate({ permission, children }: { permission: string; children: ReactNode }) {
  const { hasPermission } = usePermissions()
  return hasPermission(permission) ? children : null
}
