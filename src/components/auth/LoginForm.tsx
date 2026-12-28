import { useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import AuthField from '@/components/auth/AuthField'
import { useLogin } from '@/hooks/auth/useLogin'

export default function LoginForm() {
  const { register, submit, formState: { errors, isSubmitting } } = useLogin()
  const [help, setHelp] = useState(false)
  return <form className="auth-form" noValidate onSubmit={submit} aria-busy={isSubmitting}>
    <AuthField label="Email address" type="email" autoComplete="username" placeholder="name@company.com"
      {...register('email')} error={errors.email?.message}/>
    <AuthField label="Password" type="password" autoComplete="current-password" placeholder="Enter your password"
      {...register('password')} error={errors.password?.message}
      action={<button type="button" className="auth-link" aria-expanded={help} aria-controls="recovery"
        onClick={() => setHelp(!help)}>Forgot password?</button>}/>
    <p hidden={!help} id="recovery" className="type-description text-auth-muted">
      Contact your organization’s administrator to recover access to your staff account.
    </p>
    {errors.root && <Alert><AlertDescription>{errors.root.message}</AlertDescription></Alert>}
    <Button disabled={isSubmitting} type="submit">
      {isSubmitting ? <><LoaderCircle className="animate-spin"/> Signing in…</> : <>Sign in <ArrowRight/></>}
    </Button>
  </form>
}
