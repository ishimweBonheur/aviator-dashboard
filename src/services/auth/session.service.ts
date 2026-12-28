import { gateway } from '@/services/api/gateway'
import { apiError, ApiError } from '@/services/api/ApiError'
import { credentials, loginResponse, profileResponse } from '@/schemas/auth.schema'
import { useAuthStore } from '@/stores/auth.store'
import type { Grant, LoginValues, LogoutScope, Session } from '@/types/auth.types'

// Deliberately interceptor-free. These operations own the rotating cookie.
const auth = gateway()
const store = useAuthStore
const lockName = 'aviator-session'
const pendingKey = 'aviator-signout-pending'
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(lockName) : null
let generation = 0
let renewal: Promise<Grant> | undefined
let initialization: Promise<void> | undefined
let profileRequest: Promise<void> | undefined
let signingOut: Promise<void> | undefined
let loginPending = false

function exclusive<T>(work: () => Promise<T>): Promise<T> {
  // A rotating token cannot safely be used without a cross-document mutex.
  if (!navigator.locks) return Promise.reject(new ApiError(0, 'SERVICE_UNAVAILABLE'))
  return navigator.locks.request(lockName, work)
}

// Only a non-secret sign-out intent survives reload if the network goes down.
function pending(): LogoutScope | null {
  try {
    const value = localStorage.getItem(pendingKey)
    return value === 'all' || value === 'current' ? value : null
  } catch { return null }
}

function markPending(scope: LogoutScope | null) {
  try {
    if (scope) localStorage.setItem(pendingKey, scope)
    else localStorage.removeItem(pendingKey)
  } catch { /* Protected content remains locked in memory. */ }
}

function clear(error: string | null = null) {
  generation++
  store.setState({ grant: null, status: 'unauthenticated', error, pendingLogout: null })
}

function lockLogout(scope: LogoutScope, failed = false) {
  generation++
  store.setState({
    grant: null, pendingLogout: scope, status: failed ? 'unavailable' : 'signing-out',
    error: failed ? 'Sign-out was not confirmed by the server. Retry to finish signing out.' : null,
  })
}

function endSession(error: ApiError) {
  const id = store.getState().grant?.session.id
  clear(error.message)
  if (id) channel?.postMessage({ type: 'expired', id, code: error.code })
}

function updateSession(session: Session) {
  const grant = store.getState().grant
  if (grant?.session.id === session.id && Date.parse(session.last_activity_at) >= Date.parse(grant.session.last_activity_at)) {
    store.setState({ grant: { ...grant, session } })
  }
}

if (channel) channel.onmessage = ({ data }) => {
  const { grant } = store.getState()
  if (data.type === 'locking') lockLogout(data.scope)
  if (data.type === 'failed') lockLogout(data.scope, true)
  if (data.type === 'logout') clear()
  if (data.type === 'expired' && grant?.session.id === data.id) clear(new ApiError(401, data.code).message)
  if (data.type === 'session') updateSession(data.session)
  if (data.type === 'login' && grant && grant.session.id !== data.id) clear('Account changed in another tab. Reload to continue.')
}
window.addEventListener('storage', event => {
  if (event.key !== pendingKey) return
  if (!event.newValue) clear()
  else lockLogout(event.newValue === 'all' ? 'all' : 'current')
})

export function deadline(session: Session) {
  return Math.min(Date.parse(session.expires_at), Date.parse(session.idle_expires_at))
}

export function expired(session: Session) {
  return new ApiError(401, Date.now() >= Date.parse(session.expires_at) ? 'SESSION_EXPIRED' : 'SESSION_IDLE_TIMEOUT')
}

function commit(grant: Grant, start: number) {
  if (generation !== start || pending()) throw new ApiError(401, 'SESSION_REVOKED')
  if (deadline(grant.session) <= Date.now()) throw expired(grant.session)
  if (grant.user.status !== 'ACTIVE') throw new ApiError(403, 'ACCOUNT_DISABLED')
  store.setState({ grant, status: 'authenticated', error: null, pendingLogout: null })
  return grant
}

export function terminal(error: ApiError) {
  return ['SESSION_EXPIRED','SESSION_IDLE_TIMEOUT','SESSION_REVOKED','INVALID_REFRESH_TOKEN',
    'REFRESH_TOKEN_REUSED','ACCOUNT_DISABLED','ACCOUNT_LOCKED'].includes(error.code)
}

export async function signIn(input: LoginValues) {
  if (loginPending) return
  loginPending = true
  const start = generation
  try {
    await exclusive(async () => {
      if (start !== generation || pending()) throw new ApiError(401, 'SESSION_REVOKED')
      const response = await auth.post('/api/auth/login', credentials.parse(input))
      const grant = commit(loginResponse.parse(response.data), start)
      channel?.postMessage({ type: 'login', id: grant.session.id })
    })
  } catch (cause) {
    const error = apiError(cause)
    if (generation === start) store.setState({ error: error.message })
    throw error
  } finally { loginPending = false }
}

async function rotate() {
  const response = await auth.post('/api/auth/refresh')
  return loginResponse.parse(response.data)
}

export function refresh(): Promise<Grant> {
  if (renewal) return renewal
  const { grant, status, pendingLogout } = store.getState()
  if (pendingLogout || status === 'unauthenticated') return Promise.reject(new ApiError(401, 'SESSION_REVOKED'))
  const start = generation
  store.setState({ status: grant ? 'refreshing' : 'initializing', error: null })
  renewal = exclusive(async () => {
    if (start !== generation || pending()) throw new ApiError(401, 'SESSION_REVOKED')
    const next = await rotate()
    if (grant && next.session.id !== grant.session.id) throw new ApiError(401, 'SESSION_REVOKED')
    return commit(next, start)
  }).catch(cause => {
    const error = apiError(cause)
    if (generation === start) {
      if (error.status === 401 || terminal(error)) {
        if (!grant && error.code === 'INVALID_REFRESH_TOKEN') clear()
        else endSession(error)
      } else store.setState({ status: 'unavailable', error: error.message })
    }
    throw error
  }).finally(() => { renewal = undefined })
  return renewal
}

export function initialize() {
  if (!initialization) {
    const scope = pending()
    if (scope) lockLogout(scope, true)
    initialization = scope ? Promise.resolve() : refresh().then(() => {}, () => {})
  }
  return initialization
}

export async function access() {
  const { grant, status } = store.getState()
  if (!grant || status === 'unavailable') throw new ApiError(401, 'SESSION_REVOKED')
  if (deadline(grant.session) <= Date.now()) {
    const error = expired(grant.session)
    endSession(error)
    throw error
  }
  if (renewal || Date.parse(grant.access_expires_at) <= Date.now() + 30000 &&
      Date.parse(grant.access_expires_at) < Date.parse(grant.session.expires_at)) return refresh()
  return grant
}

export function handleTerminal(error: ApiError, token: string) {
  if (store.getState().grant?.token === token && terminal(error)) endSession(error)
}

export function syncProfile() {
  if (profileRequest) return profileRequest
  if (!store.getState().grant?.user.permissions.includes('profile.view')) return Promise.resolve()
  const start = generation
  profileRequest = (async () => {
    let grant = await access()
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await auth.get('/api/auth/me', { headers: { Authorization: 'Bearer ' + grant.token } })
        const profile = profileResponse.parse(response.data)
        if (start !== generation || store.getState().grant?.token !== grant.token) return
        if (profile.session.id !== grant.session.id || profile.user.id !== grant.user.id) throw new ApiError(401, 'SESSION_REVOKED')
        commit({ ...grant, user: profile.user, session: profile.session }, start)
        channel?.postMessage({ type: 'session', session: profile.session })
        return
      } catch (cause) {
        const error = apiError(cause)
        if (start !== generation) return
        if (!attempt && error.code === 'ACCESS_TOKEN_EXPIRED') {
          grant = await refresh()
          continue
        }
        if (error.status === 401 || terminal(error)) handleTerminal(terminal(error) ? error : new ApiError(401,'SESSION_EXPIRED'), grant.token)
        else if (error.status === 403) endSession(error)
        throw error
      }
    }
  })().finally(() => { profileRequest = undefined })
  return profileRequest
}

export function signOut(scope: LogoutScope = 'current') {
  if (signingOut) return signingOut
  const prior = store.getState().grant
  markPending(scope)
  lockLogout(scope)
  channel?.postMessage({ type: 'locking', scope })
  signingOut = exclusive(async () => {
    if (scope === 'all') {
      const grant = prior && Date.parse(prior.access_expires_at) > Date.now() ? prior : await rotate()
      await auth.post('/api/auth/logout-all', undefined, { headers: { Authorization: 'Bearer ' + grant.token } })
    } else {
      await auth.post('/api/auth/logout')
    }
    markPending(null)
    clear()
    channel?.postMessage({ type: 'logout' })
  }).catch(cause => {
    const error = apiError(cause)
    if (terminal(error) || error.status === 401) {
      markPending(null)
      clear(scope === 'all' ? 'Sign in again to confirm sign-out on other devices.' : error.message)
      channel?.postMessage({ type: 'logout' })
      return
    }
    lockLogout(scope, true)
    channel?.postMessage({ type: 'failed', scope })
  }).finally(() => { signingOut = undefined })
  return signingOut
}
