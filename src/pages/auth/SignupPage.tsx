import { Navigate, useSearchParams } from 'react-router-dom'
import { usePermissions } from '@/hooks/auth/useSession'
import ForbiddenPage from '@/pages/errors/ForbiddenPage'

export default function SignupPage() {
  const [params] = useSearchParams()
  const player = params.get('type') === 'player'
  const { hasRole, hasAnyPermission } = usePermissions()
  if (!hasRole('ADMIN') || (player && !hasAnyPermission(['players.view','players.summary']))) return <ForbiddenPage />
  return <Navigate replace to={player ? '/players?create=1' : '/staff?create=1'} />
}
