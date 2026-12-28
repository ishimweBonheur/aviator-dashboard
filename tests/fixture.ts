import { randomUUID } from 'node:crypto'
import type { BrowserContext, Page } from '@playwright/test'

export async function fixture(context: BrowserContext) {
  const now = Date.now()
  const iso = (ms: number) => new Date(now + ms).toISOString()
  const user = { id: 7, role: 'ADMIN', status: 'ACTIVE', email: randomUUID() + '@example.invalid',
    first_name: 'Test', last_name: 'Staff', permissions: ['profile.view','dashboard.view','players.view','staff.manage'] }
  const session = { id: randomUUID(), browser: 'Chrome', device: 'Windows', remember_me: false,
    created_at: iso(0), last_activity_at: iso(0), idle_expires_at: iso(1800000), expires_at: iso(14400000), current: true }
  const state = {
    user, session, valid: false, refreshes: 0, logins: 0, remember: false, me: 0, expired: false,
    failedLogin: false, logoutFailure: false, logoutAll: 0, active: 0, max: 0, delay: 0,
    unavailable: false, code: '', writes: 0, registerKeys: [] as string[], token: randomUUID(),
    access: iso(900000), reads: 0, financial: 0,
  }
  const grant = () => ({ session, user, token: state.token, access_expires_at: state.access })
  await context.route('http://localhost:27100/api/**', async route => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    const send = (json: unknown, status = 200) => route.fulfill({ status, json })
    if (path.endsWith('/refresh')) {
      state.refreshes++
      state.active++
      state.max = Math.max(state.max, state.active)
      await new Promise(resolve => setTimeout(resolve, state.delay))
      state.active--
      if (state.unavailable) return send({ code: 'SERVICE_UNAVAILABLE' }, 503)
      if (!state.valid) return send({ code: 'INVALID_REFRESH_TOKEN' }, 401)
      state.token = randomUUID()
      return send(grant())
    }
    if (path.endsWith('/login')) {
      state.logins++
      if (state.failedLogin) return send({ code: 'INVALID_CREDENTIALS' }, 401)
      state.remember = req.postDataJSON().remember_me
      state.valid = true
      return send(grant())
    }
    if (path.endsWith('/register')) {
      state.registerKeys = Object.keys(req.postDataJSON()).sort()
      return send({ status: 'accepted' }, 201)
    }
    if (path.endsWith('/logout') || path.endsWith('/logout-all')) {
      if (state.logoutFailure) return route.abort()
      if (path.endsWith('/logout-all')) state.logoutAll++
      state.valid = false
      return route.fulfill({ status: 204 })
    }
    if (path.endsWith('wallet-adjustments')) {
      state.financial++
      return send({ code: 'ACCESS_TOKEN_EXPIRED' }, 401)
    }
    if (path.endsWith('/me')) {
      state.me++
      return send({ session, user, full_name: 'Test Staff' })
    }
    if (path.endsWith('/sessions')) return send({ sessions: [session] })
    if (path.endsWith('/overview')) {
      state.reads++
      if (state.code) return send({ code: state.code }, state.code === 'INSUFFICIENT_PERMISSIONS' ? 403 : 401)
      return send({ total_users: 12, active_users: 9, active_bets: 3 })
    }
    if (path.endsWith('/session')) return send({ id: user.id, role: user.role })
    if (req.method() !== 'GET') state.writes++
    return send({ items: [] })
  })
  return state
}

export async function submitLogin(page: Page, email: string) {
  await page.getByLabel('Email address').fill(email)
  await page.locator('input[name=password]').fill(randomUUID())
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}
