import { useWatch } from 'react-hook-form'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import AuthField from '@/components/auth/AuthField'
import PasswordStrength from '@/components/auth/PasswordStrength'
import { useSignup } from '@/hooks/auth/useSignup'

export default function SignupForm({ player, onClose }: { player: boolean; onClose: () => void }) {
  const { register, control, submit, created, formState: { errors, isSubmitting } } = useSignup(player)
  const password = useWatch({ control, name: 'password', defaultValue: '' })
  if (created) return <div role="status" className="space-y-4">
    <p className="text-success-text">{'status' in created ? 'Registration request accepted.' : created.role + ' account #' + created.id + ' created.'}</p>
    <Button onClick={onClose}>Done</Button>
  </div>
  return <form className="auth-form sm:grid-cols-2 sm:gap-4 " noValidate onSubmit={submit} aria-busy={isSubmitting}>
    <AuthField label="First name" autoComplete="given-name" {...register('first_name')} error={errors.first_name?.message}/>
    <AuthField label="Last name" autoComplete="family-name" {...register('last_name')} error={errors.last_name?.message}/>
    <AuthField label="Email address" type="email" autoComplete="email" placeholder="name@company.com"
      {...register('email')} error={errors.email?.message}/>
    <AuthField label="Phone (optional)" type="tel" autoComplete="tel" required={false}
      {...register('phone')} error={errors.phone?.message}/>
    {!player && <label className="grid content-start gap-2 sm:col-span-2">Staff role
      <select {...register('role')} className="h-11 rounded-lg border border-auth-border bg-auth-input px-3">
        <option value="OPERATOR">Operator</option>
        <option value="MANAGER">Manager</option>
        <option value="ADMIN">Administrator</option>
      </select>
    </label>}
    <AuthField className="sm:col-span-2" label="Password" type="password" autoComplete="new-password" placeholder="Create a password"
      aria-describedby="requirements" {...register('password')} error={errors.password?.message}/>
    <div className="sm:col-span-2"><PasswordStrength value={password ?? ''}/></div>
    <AuthField className="sm:col-span-2" label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat the password"
      {...register('confirmPassword')} error={errors.confirmPassword?.message}/>
    {errors.root && <Alert className="sm:col-span-2"><AlertDescription>{errors.root.message}</AlertDescription></Alert>}
    <div className="flex gap-3 sm:col-span-2"><Button type="button" variant="outline" className="h-12" disabled={isSubmitting} onClick={onClose}>Cancel</Button>
    <Button className="h-12 flex-1 text-sm font-semibold" disabled={isSubmitting} type="submit">
      {isSubmitting ? <><LoaderCircle className="animate-spin"/> Creating account…</> : 'Create account'}
    </Button></div>
  </form>
}
