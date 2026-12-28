import { Link, Navigate, useSearchParams } from 'react-router-dom'
import AuthSecurityBadge from '@/components/auth/AuthSecurityBadge'
import { useAuthStore } from '@/stores/auth.store'
import { useSession } from '@/hooks/auth/useSession'

export default function SignupPage() {
  const [params] = useSearchParams()
  const player = params.get('type') === 'player'
  const { token, setToken } = useAuthStore()
  const { data, isPending, isError } = useSession()
  const allowed = token && !isError && data?.status === 'ACTIVE' && data.role === 'ADMIN' && data.permissions.includes('staff.manage') && (!player || data.permissions.some(code => ['players.view', 'players.summary'].includes(code)))
  if (allowed) return <Navigate replace to={player ? "/players?create=1" : "/staff?create=1"} />
  return <>
    <AuthSecurityBadge />
    <h1 className="type-auth-heading">Create your account</h1>
    <p className="mt-2 mb-6 text-auth-muted">
      {token && isPending ? 'Checking access…'
        : 'Only authorized staff managers can create accounts. Ask your administrator for access.'}
    </p>
    <div className="mt-6 flex flex-wrap justify-center gap-4">
      {token ? <>
        <Link className="auth-link" to="/">Back to dashboard</Link>
        <Link className="auth-link" to="/login" onClick={() => setToken(null)}>Sign out and return to login</Link>
      </> : <Link className="auth-link" to="/login" state={{ from: '/signup' }}>Sign in as a staff manager</Link>}
      {!token && <Link className="auth-link" to="/login">Back to login</Link>}
    </div>
  </>
}
