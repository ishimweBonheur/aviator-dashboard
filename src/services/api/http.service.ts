import axios from 'axios'
import { env } from '@/config/env.config'
import { gateway } from '@/services/api/gateway'
import { useAuthStore } from '@/stores/auth.store'
import { access, refresh, handleTerminal, syncProfile, terminal } from '@/services/auth/session.service'
import { ApiError, apiError } from '@/services/api/ApiError'

export const http = gateway()

declare module 'axios' {
  interface AxiosRequestConfig {
    sessionId?: string
    renewed?: boolean
  }
}

http.interceptors.request.use(async config => {
  if (config.baseURL !== env.apiUrl || !/^\/(?![\\/])/.test(config.url ?? '')) {
    throw new ApiError(0, 'VALIDATION_ERROR')
  }
  const grant = await access()
  if (config.sessionId && config.sessionId !== grant.session.id) throw new ApiError(401, 'SESSION_REVOKED')
  config.sessionId = grant.session.id
  config.headers.set('Authorization', 'Bearer ' + grant.token)
  return config
})

http.interceptors.response.use(response => {
  if (response.config.sessionId !== useAuthStore.getState().grant?.session.id) throw new ApiError(401, 'SESSION_REVOKED')
  return response
}, async (cause: unknown) => {
  if (axios.isCancel(cause)) throw cause
  const error = apiError(cause)
  const config = axios.isAxiosError(cause) && cause.config
  const grant = useAuthStore.getState().grant
  if (!config || !grant || config.sessionId !== grant.session.id) throw error
  const current = config.headers.get('Authorization') === 'Bearer ' + grant.token
  if (terminal(error)) {
    if (current) handleTerminal(error, grant.token)
  } else if (error.code === 'ACCESS_TOKEN_EXPIRED') {
    if (config.renewed) throw error
    if (current) await refresh()
    if (['get','head'].includes(config.method ?? 'get')) {
      config.renewed = true
      return http.request(config)
    }
  } else if (current && (error.status === 401 || error.status === 403)) {
    if (grant.user.permissions.includes('profile.view')) void syncProfile().catch(() => {})
  }
  throw error
})
