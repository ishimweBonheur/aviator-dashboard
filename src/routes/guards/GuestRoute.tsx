import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'
import { canView, pages, profile, sessions } from '@/config/navigation.config'

export default function GuestRoute() {
  const grant = useAuthStore(state => state.grant)
  const { state } = useLocation()
  if (!grant) return <Outlet />
  const from = state?.from
  const allowed = typeof from === 'string' && [...pages, profile, sessions].some(page =>
    page.path === from.split(/[?#]/)[0] && canView(page, grant.user.permissions))
  return <Navigate replace to={allowed ? from : '/'} />
}
