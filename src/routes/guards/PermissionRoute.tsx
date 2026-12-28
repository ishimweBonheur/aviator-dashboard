import type { ReactNode } from 'react'
import ForbiddenPage from '@/pages/errors/ForbiddenPage'
import { usePermissions } from '@/hooks/auth/useSession'

export default function PermissionRoute({ permissions, children }: { permissions: string[]; children: ReactNode }) {
  const { hasAnyPermission } = usePermissions()
  return permissions.length && !hasAnyPermission(permissions) ? <ForbiddenPage /> : children
}
