import { brandConfig } from '@/config/brand.config'
import LoginForm from '@/components/auth/LoginForm'
import AuthSecurityBadge from '@/components/auth/AuthSecurityBadge'

export default function LoginPage() {
  return <>
    <AuthSecurityBadge />
    <h1 className="type-auth-heading">Welcome back</h1>
    <p className="mt-2 mb-8 text-auth-muted">Sign in to your {brandConfig.name} account.</p>
    <LoginForm />
  </>
}
