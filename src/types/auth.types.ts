import type { z } from 'zod'
import type { credentials, signup } from '@/schemas/auth.schema'

export type LoginValues = z.infer<typeof credentials>
export type SignupValues = z.infer<typeof signup>

export interface AuthState {
  token: string | null
  setToken: (token: string | null) => void
}
