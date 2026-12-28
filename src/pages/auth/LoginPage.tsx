import { Link, Navigate, useLocation } from 'react-router-dom'
import LoginForm from '@/components/auth/LoginForm'
import AuthSecurityBadge from '@/components/auth/AuthSecurityBadge'
import { useAuthStore } from '@/stores/auth.store'
import { pages, profile } from '@/config/navigation.config'

export default function LoginPage() {
  const token = useAuthStore(state => state.token)
  const { state } = useLocation()
  const destination = [...pages, profile].find(page => page.path === state?.from)
  if (token) return <Navigate replace to={state?.from === '/signup' ? '/signup' : destination?.path ?? '/'} />
  return <>
    <AuthSecurityBadge />
    <h1 className="type-auth-heading">Welcome back</h1>
    <p className="mt-2 mb-8 text-auth-muted">Sign in to your Aviator administration account.</p>
    <LoginForm />
    <p className="mt-6 text-center type-description text-auth-muted">Need access? <Link className="auth-link" to="/signup">Staff account setup</Link></p>
  </>
}
