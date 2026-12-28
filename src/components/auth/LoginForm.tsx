import { useAuthStore } from '@/stores/auth.store'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import AuthField from '@/components/auth/AuthField'
import { useLogin } from '@/hooks/auth/useLogin'

export default function LoginForm() {
  const { register, submit, formState: { errors, isSubmitting } } = useLogin()
  const message = useAuthStore(state => state.error)
  return <form className="auth-form" noValidate onSubmit={submit} aria-busy={isSubmitting}>
    <AuthField label="Email address" type="email" autoComplete="username" placeholder="name@company.com"
      {...register('email')} error={errors.email?.message}/>
    <AuthField label="Password" type="password" autoComplete="current-password" placeholder="Enter your password"
      {...register('password')} error={errors.password?.message}
    />
    <label className="flex items-center gap-2">
      <input type="checkbox" className="size-4 rounded accent-primary" {...register('remember_me')}/>
      Remember me
    </label>
    {(errors.root || message) && <Alert><AlertDescription>{errors.root?.message ?? message}</AlertDescription></Alert>}
    <Button disabled={isSubmitting} type="submit">
      {isSubmitting ? <><LoaderCircle className="animate-spin"/> Signing in…</> : <>Sign in <ArrowRight/></>}
    </Button>
  </form>
}
