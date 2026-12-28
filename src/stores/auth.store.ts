import { create } from 'zustand'
import type { AuthState } from '@/types/auth.types'

export const useAuthStore = create<AuthState>(set => ({
  token: null,
  setToken: token => set({ token }),
}))
