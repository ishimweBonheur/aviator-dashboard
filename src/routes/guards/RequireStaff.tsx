import { Navigate, useLocation } from 'react-router-dom'
import { canView, pages, profile } from '@/config/navigation.config'
import { useSession } from '@/hooks/auth/useSession'
import { useAuthStore } from '@/stores/auth.store'
import DashboardLayout from '@/layouts/DashboardLayout'
import { Button } from '@/components/ui/button'

export default function RequireStaff() {
  const { pathname } = useLocation()
  const { token, setToken } = useAuthStore()
  const { data, isPending, isError, refetch } = useSession()
  if (!token) return <Navigate replace to="/login" state={{ from: pathname }} />
  if (isPending) return <main className="p-6" role="status">Checking access…</main>
  const allowed = pages.filter(page => data && canView(page, data.permissions))
  if (isError || !data || data.status !== 'ACTIVE' || data.role === 'USER' || !allowed.length) {
    return <main className="mx-auto max-w-lg space-y-4 p-6">
      <p role="alert">{isError ? 'Could not verify access.' : 'This account has no administration access.'}</p>
      <Button onClick={() => refetch()}>Retry</Button>
      <Button variant="ghost" onClick={() => setToken(null)}>Sign out</Button>
    </main>
  }
  if (pathname !== profile.path && !allowed.some(page => page.path === pathname)) {
    return <Navigate replace to={allowed[0].path} />
  }
  return <DashboardLayout />
}
