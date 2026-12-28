import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { credentials } from '@/schemas/auth.schema'
import { login } from '@/services/auth/auth.service'
import { ApiError } from '@/services/api/ApiError'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginValues } from '@/types/auth.types'

export function useLogin() {
  const form = useForm<LoginValues>({ resolver: zodResolver(credentials) })
  const setToken = useAuthStore(state => state.setToken)
  const submit = form.handleSubmit(async values => {
    try {
      const result = await login(values)
      setToken(result.token)
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      const message = status === 401 ? 'Check your email and password.'
        : status === 403 ? 'Access denied. Contact your administrator.'
        : status === 429 ? 'Too many attempts. Try again later.'
        : 'Sign-in is unavailable. Please try again later.'
      form.setError('root', { message })
    }
  })
  return { ...form, submit }
}
