import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { credentials } from '@/schemas/auth.schema'
import { signIn } from '@/services/auth/session.service'
import { apiError } from '@/services/api/ApiError'
import type { LoginValues } from '@/types/auth.types'

export function useLogin() {
  const form = useForm<LoginValues>({ resolver: zodResolver(credentials), defaultValues: { remember_me: false } })
  const submit = form.handleSubmit(async values => {
    try {
      await signIn(values)
    } catch (cause) {
      const error = apiError(cause)
      form.setError(error.code === 'VALIDATION_ERROR' ? 'email' : 'root', { message: error.message })
    }
  })
  return { ...form, submit }
}
