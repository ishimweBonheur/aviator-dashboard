import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function PasswordInput({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return <div className="relative">
    <Input {...props} type={visible ? 'text' : 'password'} className={props.className + ' pr-12'} />
    <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 text-auth-muted"
      aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-controls={props.id}
      onClick={() => setVisible(value => !value)}><Icon className="size-[18px]"/></Button>
  </div>
}
