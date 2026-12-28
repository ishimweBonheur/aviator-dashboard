import axios from 'axios'
import { env } from '@/config/env.config'
import { useAuthStore } from '@/stores/auth.store'
import { ApiError } from '@/services/api/ApiError'

export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use(config => {
  if (config.baseURL !== env.apiUrl || !/^\/(?![\\/])/.test(config.url ?? '')) {
    throw new ApiError(0, 'Expected a gateway-relative path')
  }
  const { token } = useAuthStore.getState()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

http.interceptors.response.use(response => response, (error: unknown) => {
  if (axios.isCancel(error) || error instanceof ApiError) throw error
  if (!axios.isAxiosError(error)) throw new ApiError(0, 'Unexpected request error')

  const status = error.response?.status ?? 0
  const { token, setToken } = useAuthStore.getState()
  if (status === 401 && token && error.config?.headers.get('Authorization') === `Bearer ${token}`) {
    setToken(null)
  }
  throw new ApiError(status, status ? `Gateway request failed (${status})` : 'Gateway unavailable')
})
