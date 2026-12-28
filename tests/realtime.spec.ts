import { expect, test, type WebSocketRoute } from '@playwright/test'
import { gameSnapshotSchema, parseRealtimeMessage } from '../src/types/realtime.types'
import { fixture } from './fixture'

const timestamp = '2026-12-28T13:00:00.123456789Z'

const events = [
  { type: 'ROUND_OPENED', timestamp, round_id: 42, round_number: 1042 },
  { type: 'COUNTDOWN', timestamp, round_id: 42, round_number: 1042, seconds_remaining: 5, betting_closes_at: '2026-12-28T13:00:05Z' },
  { type: 'ROUND_STARTED', timestamp, round_id: 42, round_number: 1042, multiplier: '1.00', betting_closes_at: '2026-12-28T13:00:05Z' },
  { type: 'MULTIPLIER_UPDATE', timestamp, round_id: 42, round_number: 1042, multiplier: '1.27' },
  { type: 'ROUND_CRASHED', timestamp, round_id: 42, round_number: 1042, crash_point: '1.49' },
  { type: 'ROUND_SETTLED', timestamp, round_id: 42, round_number: 1042 },
  { type: 'BET_PLACED', timestamp, round_id: 42, round_number: 1042, bet_id: 81, amount: '50.00' },
  { type: 'BET_CANCELLED', timestamp, round_id: 42, round_number: 1042, bet_id: 81, amount: '50.00' },
  { type: 'BET_CASHED_OUT', timestamp, round_id: 42, round_number: 1042, bet_id: 82, multiplier: '1.27', payout: '63.50' },
]

test('parses all documented public event variants without changing decimal strings', () => {
  for (const event of events) {
    const parsed = parseRealtimeMessage(JSON.stringify(event))
    expect(parsed?.type).toBe(event.type)
    if (parsed?.type === 'BET_CASHED_OUT') expect(parsed.payout).toBe('63.50')
  }
})

test('rejects malformed, extended, and partially optional event payloads', () => {
  expect(parseRealtimeMessage('{')).toBeNull()
  expect(parseRealtimeMessage(JSON.stringify({ ...events[0], user_id: 123 }))).toBeNull()
  expect(parseRealtimeMessage(JSON.stringify({ ...events[1], amount: '5' }))).toBeNull()
  expect(parseRealtimeMessage(JSON.stringify({
    type: 'ROUND_OPENED', timestamp, round_id: 42, round_number: 1042, seconds_remaining: 5,
  }))).toBeNull()
})

test('strips any seed fields from snapshots before realtime state receives them', () => {
  const parsed = gameSnapshotSchema.parse({
    server_time: timestamp,
    phase: 'RUNNING',
    seconds_remaining: 0,
    current_multiplier: '1.25',
    running: {
      id: 42, round_number: 1042, status: 'RUNNING',
      server_seed: 'never-forward-this', crash_point: '1.49',
    },
    upcoming: null,
  })
  expect(parsed.running).not.toHaveProperty('server_seed')
  expect(parsed.running).not.toHaveProperty('crash_point')
})

test('reconnects after close, recovers from a snapshot, and keeps one socket per tab', async ({ context, page }) => {
  const state = await fixture(context)
  state.valid = true
  state.user.permissions.push('rounds.view', 'reports.view')

  const now = () => new Date().toISOString()
  const snapshot = () => ({
    server_time: now(),
    phase: 'RUNNING',
    seconds_remaining: 4,
    current_multiplier: '1.20',
    running: { id: 42, round_number: 1042, status: 'RUNNING', started_at: now() },
    upcoming: { id: 43, round_number: 1043, status: 'BETTING_OPEN' },
  })
  let snapshotReads = 0
  await context.route('http://localhost:27100/api/admin/game/current', route => {
    snapshotReads++
    return route.fulfill({ json: snapshot() })
  })
  await context.route('http://localhost:27100/api/game/rounds/current', route =>
    route.fulfill({ json: snapshot() }))

  const sockets: WebSocketRoute[] = []
  const socketUrls: string[] = []
  let clientCloses = 0
  await context.routeWebSocket('ws://localhost:7100/ws', socket => {
    const socketIndex = sockets.length
    sockets.push(socket)
    socketUrls.push(socket.url())
    socket.onClose((code, reason) => {
      if (socketIndex === 1) clientCloses++
      void socket.close({ code, reason })
    })
  })

  await page.goto('/game/current')
  await expect(page.getByLabel('Realtime connection')).toHaveText('Connected')
  await expect(page.getByText('Game state synchronized with the API Gateway.')).toBeVisible()
  await expect(page.getByText('1042 · RUNNING')).toBeVisible()
  await expect(page.getByText('1043 · BETTING_OPEN')).toBeVisible()
  await expect.poll(() => sockets.length).toBe(1)
  expect(socketUrls).toEqual(['ws://localhost:7100/ws'])

  sockets[0].send(JSON.stringify({
    type: 'MULTIPLIER_UPDATE', timestamp: new Date(Date.now() - 1000).toISOString(),
    round_id: 42, round_number: 1042, multiplier: '9.99',
  }))
  await expect(page.getByText('1.20×', { exact: true })).toBeVisible()

  sockets[0].send(JSON.stringify({
    type: 'COUNTDOWN', timestamp: new Date(Date.now() + 1000).toISOString(),
    round_id: 43, round_number: 1043, seconds_remaining: 5,
    betting_closes_at: new Date(Date.now() + 5000).toISOString(),
  }))
  await expect(page.getByText('5s', { exact: true })).toBeVisible()

  const eventBase = Date.now() + 1000
  const later = (offset: number) => new Date(eventBase + offset).toISOString()
  const sameMillisecondTime = new Date(eventBase + 1450)
  const sameMillisecond = (nanoseconds: string) =>
    `${sameMillisecondTime.toISOString().slice(0, 19)}.${String(sameMillisecondTime.getUTCMilliseconds()).padStart(3, '0')}${nanoseconds}Z`
  const liveEvents = [
    { type: 'ROUND_OPENED', timestamp: later(1000), round_id: 43, round_number: 1043 },
    { type: 'BET_PLACED', timestamp: later(1100), round_id: 42, round_number: 1042, bet_id: 81, amount: '50.00' },
    { type: 'BET_CANCELLED', timestamp: later(1200), round_id: 42, round_number: 1042, bet_id: 81, amount: '50.00' },
    { type: 'ROUND_STARTED', timestamp: later(1300), round_id: 43, round_number: 1043, multiplier: '1.00' },
    { type: 'MULTIPLIER_UPDATE', timestamp: later(1400), round_id: 43, round_number: 1043, multiplier: '1.27' },
    { type: 'MULTIPLIER_UPDATE', timestamp: sameMillisecond('000001'), round_id: 43, round_number: 1043, multiplier: '1.30' },
    { type: 'MULTIPLIER_UPDATE', timestamp: sameMillisecond('000002'), round_id: 43, round_number: 1043, multiplier: '1.31' },
    { type: 'MULTIPLIER_UPDATE', timestamp: sameMillisecond('000000'), round_id: 43, round_number: 1043, multiplier: '1.29' },
    { type: 'BET_CASHED_OUT', timestamp: later(1600), round_id: 42, round_number: 1042, bet_id: 82, multiplier: '1.27', payout: '63.50' },
    { type: 'ROUND_CRASHED', timestamp: later(1700), round_id: 43, round_number: 1043, crash_point: '1.49' },
    { type: 'ROUND_SETTLED', timestamp: later(1800), round_id: 43, round_number: 1043 },
  ]
  for (const event of liveEvents) sockets[0].send(JSON.stringify(event))
  await expect(page.getByText('1.31×', { exact: true })).toBeVisible()
  await expect(page.getByText('1.29×', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Public bet 82 cashed out · 1.27× · 63.50')).toBeVisible()
  await expect(page.getByText('ROUND SETTLED · #1043')).toBeVisible()
  await expect(page.getByText('1043 · SETTLED')).toBeVisible()

  const readsBeforeReconnect = snapshotReads
  await sockets[0].close({ code: 1001, reason: 'test reconnect' })
  await expect.poll(() => sockets.length, { timeout: 5000 }).toBe(2)
  await expect.poll(() => snapshotReads).toBeGreaterThan(readsBeforeReconnect)
  await expect(page.getByText('Game state synchronized with the API Gateway.')).toBeVisible()
  await page.goto('/dashboard')
  await expect.poll(() => clientCloses).toBeGreaterThan(0)
  await page.waitForTimeout(800)
  expect(sockets).toHaveLength(2)

  const other = await context.newPage()
  await other.goto('/game/current')
  await expect(other.getByLabel('Realtime connection')).toHaveText('Connected')
  await expect.poll(() => sockets.length, { timeout: 5000 }).toBe(3)
  expect(socketUrls).toEqual([
    'ws://localhost:7100/ws',
    'ws://localhost:7100/ws',
    'ws://localhost:7100/ws',
  ])
})
