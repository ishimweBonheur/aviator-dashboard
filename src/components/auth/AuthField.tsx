import type { ComponentProps, ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import PasswordInput from '@/components/auth/PasswordInput'

type Props = ComponentProps<'input'> & { label: string; name: string; error?: string; action?: ReactNode }

export default function AuthField({ label, error, action, className, ...input }: Props) {
  const props = {
    ...input,
    id: input.name,
    required: input.required ?? true,
    'aria-invalid': !!error,
    'aria-describedby': [input['aria-describedby'], error && input.name + '-error'].filter(Boolean).join(' ') || undefined,
    className: 'h-11 rounded-lg border-auth-border bg-auth-input text-sm dark:bg-auth-input',
  }
  return <div className={`grid content-start gap-2 ${className ?? ''}`}>
    <div className="flex flex-wrap items-center justify-between gap-1">
      <Label htmlFor={input.name}>{label}</Label>{action}
    </div>
    {input.type === 'password' ? <PasswordInput {...props} label={label}/> : <Input {...props}/>}
    {error && <p id={input.name + '-error'} role="alert" className="type-caption text-link">{error}</p>}
  </div>
}
