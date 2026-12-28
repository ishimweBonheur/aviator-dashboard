import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'
import { canView, pages } from '@/config/navigation.config'
import UnauthorizedPage from '@/pages/errors/UnauthorizedPage'

export default function ProtectedRoute() {
  const grant = useAuthStore(state => state.grant)
  const { pathname, search, hash } = useLocation()
  if (!grant) return <Navigate replace to="/login" state={{ from: pathname + search + hash }} />
  const user = grant.user
  const first = pages.find(page => canView(page, user.permissions))
  if (!first || user.status !== 'ACTIVE' || !['ADMIN','MANAGER','OPERATOR'].includes(user.role)) {
    return <UnauthorizedPage />
  }
  return pathname === '/' ? <Navigate replace to={first.path} /> : <Outlet />
}
