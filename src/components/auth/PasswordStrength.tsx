import { Circle, CircleCheck } from 'lucide-react'
import { requirements } from '@/schemas/auth.schema'

export default function PasswordStrength({ value }: { value: string }) {
  return <ul id="requirements" className="mt-[-.5rem] grid gap-2 type-caption sm:grid-cols-2">
    {requirements.map(rule => {
      const met = rule.test(value)
      const Icon = met ? CircleCheck : Circle
      return <li key={rule.label} className={`flex items-center gap-2 ${met ? 'text-success-text' : 'text-auth-muted'}`}>
        <Icon size={14}/><span className="sr-only">{met ? 'Met' : 'Required'}</span>{rule.label}
      </li>
    })}
  </ul>
}
