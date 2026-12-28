import { create } from 'zustand'
import type { AuthState } from '@/types/auth.types'

export const useAuthStore = create<AuthState>(() => ({
  grant: null, status: 'initializing', error: null, pendingLogout: null,
}))
