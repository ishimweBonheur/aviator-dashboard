import { expect, test, type BrowserContext, type WebSocketRoute } from '@playwright/test'
import { fixture } from './fixture'
import { round } from '../src/schemas/game.schema'

const host = 'http://localhost:27100'
const row = (id: number) => ({
  id, round_number: id, status: 'SETTLED', created_at: '2026-12-28T09:00:00Z',
  started_at: '2026-12-28T09:00:20Z', ended_at: '2026-12-28T09:00:25Z',
  crash_point: ['1.25','3.51','1.84','6.92','2.93','12.32','1.98'][id % 7],
})
async function setup(context: BrowserContext) {
  const state = await fixture(context)
  state.valid = true
  state.user.permissions.push('rounds.view','reports.view')
  const sockets: WebSocketRoute[] = []
  await context.routeWebSocket('ws://localhost:7100/ws', socket => { sockets.push(socket) })
  await context.route(/\/api\/(admin\/game|game\/rounds)\/current$/, route => route.fulfill({ json: {
    server_time: new Date().toISOString(), phase: 'RUNNING', seconds_remaining: 0,
    running: { ...row(51), status: 'RUNNING' }, upcoming: null, current_multiplier: '1.30',
  } }))
  return sockets
}

test('redacts premature outcomes and ignores seed fields', () => {
  const result = round.parse({ ...row(1), status: 'RUNNING', server_seed: 'private' })
  expect(result.crash_point).toBeUndefined()
  expect(result).not.toHaveProperty('server_seed')
})

test('round history, details, verification and service checks share one connection', async ({ context,page }) => {
  const sockets = await setup(context)
  await context.route(host + '/api/admin/rounds?*', route => {
    const q = new URL(route.request().url()).searchParams
    const page = Number(q.get('page'))
    const page_size = Number(q.get('page_size'))
    const items = Array.from({ length: page_size },(_,i) => row(50-(page-1)*page_size-i))
    return route.fulfill({ json: { page, page_size, total: 50, items } })
  })
  await context.route(host + '/api/admin/rounds/25', r => r.fulfill({ json: {
    round: row(25), totals: { wagered: '123456789123456789.09', payouts: '20.00', ggr: '123456789123456769.09' },
  } }))
  await context.route(host + '/api/game/rounds/25', r => r.fulfill({ json: row(25) }))
  await context.route(host + '/api/game/rounds/25/fairness', r => r.fulfill({ json: {
    ...row(25), server_seed_hash: 'published-commitment', server_seed: 'published-seed', nonce: 25,
  } }))
  let checks = 0
  await context.route(host + '/api/game/rounds/25/verify', r => {
    checks++
    return checks === 3 ? r.fulfill({ status: 503 }) : r.fulfill({ json: { verified: checks === 1, message: 'Backend result' } })
  })
  await context.route(host + '/game/health', r => r.fulfill({ json: { status: 'ok' } }))
  let ready = true
  await context.route(host + '/game/ready', r => r.fulfill({ status: ready ? 200 : 503, json: { status: ready ? 'ready' : 'unavailable' } }))
  await page.goto('/game/rounds')
  await expect(page.locator('.recharts-surface:visible').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const theme of ['light','dark']) {
    await page.getByLabel(theme + ' mode',{ exact: true }).click()
    await page.screenshot({ path: 'docs/screenshots/game-' + theme + '.png', animations: 'disabled' })
  }
  await page.getByRole('button',{ name: 'Next' }).click()
  await page.getByText('#25',{ exact:true }).last().click()
  await expect(page.getByText('123456789123456789.09')).toBeVisible()
  await page.getByText('Verify fairness').click()
  await expect(page.getByText('published-seed')).toBeVisible()
  for (const status of ['Verified','Verification failed','Verification unavailable']) {
    await page.getByText('Verify round').click()
    await expect(page.getByText(status,{ exact:true })).toBeVisible()
  }
  await page.getByRole('link',{ name: 'Game Service' }).click()
  await expect(page.getByText('Ready',{ exact:true })).toBeVisible()
  ready = false
  await page.getByRole('button',{ name: 'Refresh' }).click()
  await expect(page.getByText('Not ready',{ exact:true })).toBeVisible()
  await context.route(host + '/game/health', r => r.fulfill({ status: 502 }))
  await page.getByRole('button',{ name: 'Refresh' }).click()
  await expect(page.getByText('Unavailable',{ exact:true })).toBeVisible()
  expect(sockets).toHaveLength(1)
  await page.setViewportSize({ width: 375, height: 812 })
  expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy()
})

test('settlement recovers delayed history and deduplicates events', async ({page,context}) => {
  const sockets = await setup(context)
  let settled = false
  let reads = 0
  await context.route(host + '/api/game/rounds', route => route.fulfill({ json: [row(settled && ++reads >= 2 ? 51 : 50)] }))
  await page.goto('/game/live')
  await expect(page.getByText('Game state synchronized with the API Gateway.')).toBeVisible()
  await expect(page.getByText(/^#50 ·/)).toBeVisible()
  settled = true
  const event = JSON.stringify({ type:'ROUND_SETTLED', round_id:51, round_number:51, timestamp:new Date(Date.now()+100).toISOString() })
  sockets[0].send(event)
  sockets[0].send(event)
  await expect(page.getByText('Round 51 settled')).toHaveCount(1)
  await expect(page.getByText(/^#51 ·/)).toBeVisible()
})

test('permission guard, invalid IDs, missing records and empty data',async ({page,context}) => {
  const state = await fixture(context)
  state.valid = true
  await page.goto('/game/live')
  await expect(page.getByText('Access denied')).toBeVisible()
  await expect(page.getByRole('link',{name:'Game Rounds'})).toHaveCount(0)
  await setup(context)
  await page.goto('/game/rounds/bad')
  await expect(page.getByText('Invalid round ID.')).toBeVisible()
  await context.route(host + '/api/admin/rounds/77',r => r.fulfill({ status:404 }))
  await page.goto('/game/rounds/77')
  await expect(page.getByText('Round not found.')).toBeVisible()
  await context.route(host + '/api/admin/rounds?*',r => r.fulfill({ json:{ page:1,page_size:25,total:0,items:[] } }))
  await page.goto('/game/rounds')
  await expect(page.getByText('No matching rounds.')).toBeVisible()
})

test('a denied protected snapshot never falls back to public current', async ({page,context}) => {
  await setup(context)
  let publicReads = 0
  await context.route(host + '/api/game/rounds/current', r => {
    publicReads++
    return r.abort()
  })
  await context.route(host + '/api/admin/game/current', r => r.fulfill({status:403}))
  await page.goto('/game/live')
  await expect(page.getByText('You do not have permission to perform this action.')).toBeVisible()
  await expect(page.getByText('Live multiplier')).toHaveCount(0)
  expect(publicReads).toBe(0)
})

test('hidden round values during snapshot recovery and invalid responses', async ({page,context}) => {
  await setup(context)
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await context.route(host + '/api/admin/game/current', async route => {
    await gate
    await route.fulfill({ json: { phase: 'RUNNING' } })
  })
  await page.goto('/game/live')
  await expect(page.getByText('Synchronizing the current-round snapshot…')).toBeVisible()
  release()
  await expect(page.getByText('Retry synchronization',{ exact:true })).toBeVisible()
  await expect(page.getByText('Live multiplier')).toHaveCount(0)
})
