import type { z } from 'zod'
import type { credentials, signup, loginResponse, account, session } from '@/schemas/auth.schema'

export type LoginValues = z.infer<typeof credentials>
export type SignupValues = z.infer<typeof signup>
export type Grant = z.infer<typeof loginResponse>
export type Account = z.infer<typeof account>
export type Session = z.infer<typeof session>
export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated' | 'refreshing' | 'unavailable' | 'signing-out'
export type LogoutScope = 'current' | 'all'
export interface AuthState {
  grant: Grant | null
  status: AuthStatus
  error: string | null
  pendingLogout: LogoutScope | null
}
