import axios from 'axios'

const messages: Record<string, string> = {
  INVALID_CREDENTIALS: 'Check your email and password.',
  ACCOUNT_DISABLED: 'This account is suspended. Contact your administrator.',
  ACCOUNT_LOCKED: 'This account is locked. Contact your administrator.',
  ACCESS_TOKEN_EXPIRED: 'Your access expired. Please try again.',
  SESSION_EXPIRED: 'Your session expired. Please sign in again.',
  SESSION_REVOKED: 'Your session was revoked. Please sign in again.',
  SESSION_IDLE_TIMEOUT: 'You were signed out due to inactivity.',
  INVALID_REFRESH_TOKEN: 'Please sign in again.',
  REFRESH_TOKEN_REUSED: 'Your session ended for security reasons. Sign in again.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Wait before trying again.',
  INSUFFICIENT_PERMISSIONS: 'You do not have permission to perform this action.',
  VALIDATION_ERROR: 'Check the information you entered.',
  SERVICE_UNAVAILABLE: 'The service is temporarily unavailable. Please try again.',
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, retryAfter?: string) {
    const message = Object.hasOwn(messages, code) ? messages[code] : 'The request could not be completed.'
    super(code === 'RATE_LIMIT_EXCEEDED' && retryAfter && /^\d+$/.test(retryAfter)
      ? 'Too many requests. Retry in ' + retryAfter + ' seconds.' : message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function apiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  const response = axios.isAxiosError(error) ? error.response : undefined
  const status = response?.status ?? 0
  const code = response?.data?.code
  return new ApiError(status, typeof code === 'string' && Object.hasOwn(messages, code) ? code :
    status === 403 ? 'INSUFFICIENT_PERMISSIONS' : status === 429 ? 'RATE_LIMIT_EXCEEDED' :
    status === 400 ? 'VALIDATION_ERROR' : 'SERVICE_UNAVAILABLE', response?.headers['retry-after'])
}
