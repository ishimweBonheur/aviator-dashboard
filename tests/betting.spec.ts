import { expect, test, type BrowserContext, type WebSocketRoute } from '@playwright/test'
import { fixture } from './fixture'
import { minorUnits, rwf } from '../src/utils/betting.utils'
import { reportSchema, resources } from '../src/schemas/betting.schema'

const host = 'http://localhost:27100'
const row = {
  id: 123, user_id: 32, username: 'Test player', round_id: 81, bet_number: 1,
  status: 'CASHED_OUT', amount: '1250.50', payout: '2501.00', cashout_multiplier: '2.0000',
  placed_at: '2026-12-28T08:00:00Z', cashed_out_at: '2026-12-28T08:00:05Z',
}
const response = (items: unknown[]) => ({ items, total: items.length, page: 1, page_size: 25 })

async function setup(context: BrowserContext) {
  const auth = await fixture(context)
  auth.valid = true
  auth.user.permissions.push('reports.view','rounds.view')
  const sockets: WebSocketRoute[] = []
  await context.routeWebSocket('ws://localhost:7100/ws', socket => { sockets.push(socket) })
  await context.route(host + '/api/game/rounds/current', r => r.fulfill({ json: {
    server_time: new Date().toISOString(), running: { id:81, round_number:81, status:'RUNNING' },
    upcoming:null, seconds_remaining:0, phase:'RUNNING',
  } }))
  return { sockets, auth }
}

test('currency uses exact minor units and rejects unsupported denominations', () => {
  expect(rwf(minorUnits('9999999999999999.99') + minorUnits('0.02'))).toBe('RWF 10,000,000,000,000,000.01')
  expect(reportSchema('bets').safeParse(response([{...row,currency:'USD'}])).success).toBe(false)
})

test('protected reports, scoped search, drawer, filters, pagination and themes', async ({page,context}) => {
  const { sockets } = await setup(context)
  const requests: URL[] = []
  const playerCalls: string[] = []
  page.on('request',req => {
    if (new URL(req.url()).pathname.startsWith('/api/bets')) playerCalls.push(req.url())
  })
  await context.route(/\/api\/admin\/(bets|auto-bets|auto-cashouts)\?/, route => {
    const url = new URL(route.request().url())
    requests.push(url)
    const page = Number(url.searchParams.get('page'))
    const page_size = Number(url.searchParams.get('page_size'))
    const items = Array.from({length:page_size},(_,i) => {
      const status = ['CASHED_OUT','ACTIVE','CANCELLED','LOST'][i%4]
      const cashed = status === 'CASHED_OUT'
      return { ...row, id:123-i-(page-1)*page_size, status, auto_cashout_multiplier:'3.00',
        cashout_source:cashed ? 'MANUAL' : null, payout:cashed ? row.payout : '0.00',
        cashout_multiplier:cashed ? row.cashout_multiplier : null,
        cashed_out_at:cashed ? row.cashed_out_at : null,
        placed_at:new Date(Date.parse(row.placed_at)-i*86400000).toISOString() }
    })
    return route.fulfill({ json:{ items,page,page_size,total:50 } })
  })
  await page.goto('/bets')
  await expect(page.getByText('#123')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const theme of ['light','dark']) {
    await page.getByLabel(theme + ' mode',{exact:true}).click()
    await page.screenshot({path:'docs/screenshots/betting-'+theme+'.png',animations:'disabled'})
  }
  await page.getByText(/Page analytics/).click()
  await expect(page.getByRole('group',{ name:'Daily amounts in RWF' }).locator('svg').first()).toBeVisible()
  await page.getByLabel('Bet ID · This page').fill('123')
  await expect(page.getByText('#122')).toHaveCount(0)
  await page.getByText('#123').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Test player')).toBeVisible()
  await expect(dialog.getByText('RWF 1,250.50')).toBeVisible()
  await expect(dialog.getByRole('link')).toHaveAttribute('href','/game/rounds/81')
  await page.keyboard.press('Escape')
  await page.getByRole('textbox',{name:'Player ID'}).fill('32')
  await page.getByRole('textbox',{name:'Round ID'}).fill('81')
  await page.getByRole('combobox',{name:'Status'}).selectOption('ACTIVE')
  await page.getByLabel('Page size').selectOption('10')
  await page.getByLabel('Placed from').fill('2026-12-01T00:00')
  await page.getByRole('button',{name:'Apply'}).click()
  await expect(page).toHaveURL(/size=10/)
  await expect(page.getByText('#114',{exact:true})).toBeVisible()
  await page.getByText('Next',{exact:true}).click()
  await expect.poll(() => requests.at(-1)?.searchParams.get('page')).toBe('2')
  expect(Object.fromEntries(requests.at(-1)!.searchParams)).toMatchObject({
    page_size:'10', user_id:'32', round_id:'81', status:'ACTIVE', from:expect.stringMatching(/Z$/),
  })
  await page.getByRole('link',{name:'Auto Bets'}).click()
  await expect(page.getByText('#123')).toBeVisible()
  await expect(page.getByText('Recorded payouts · This page')).toHaveCount(0)
  await page.getByRole('link',{name:'Auto Cashouts'}).click()
  await expect(page.getByRole('heading',{level:2,name:'Auto Cashouts'})).toBeVisible()
  await expect(page.getByRole('columnheader',{name:/Cashout ×/})).toBeVisible()
  await page.getByText('#123').click()
  await expect(dialog.getByText('3.00×')).toBeVisible()
  await expect(dialog.getByText('2.0000×')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await page.setViewportSize({ width:375,height:800 })
  expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy()
  expect(sockets).toHaveLength(1)
  expect(playerCalls).toEqual([])
})

test('empty pages and delayed reporting after a public notification', async ({page,context}) => {
  const { sockets } = await setup(context)
  let changed = false
  let reads = 0
  for (const resource of resources) {
    await context.route(host + '/api/admin/' + resource + '?*',route =>
      route.fulfill({ json:response(changed && ++reads > 1 ? [row] : []) }))
    await page.goto('/betting/' + resource)
    await expect(page.getByText('No matching transactions.')).toBeVisible()
  }
  await page.goto('/betting/bets')
  await expect(page.getByText(/Recent public activity · connected/)).toBeVisible()
  await expect(page.getByText('No matching transactions.')).toBeVisible()
  changed = true
  sockets.at(-1)!.send(JSON.stringify({ type:'BET_PLACED',timestamp:new Date(Date.now()+500).toISOString(),
    bet_id:123,round_id:81,round_number:81,amount:'1250.50' }))
  await expect(page.getByText('#123')).toBeVisible()
  expect(reads).toBe(2)
})

test('access guard, unavailable reports, session revocation and service checks', async ({page,context}) => {
  const state = await fixture(context)
  state.valid = true
  await page.goto('/betting/bets')
  await expect(page.getByText('Access denied')).toBeVisible()
  await expect(page.getByRole('link',{name:'All Bets'})).toHaveCount(0)
  await setup(context)
  await context.route(host+'/betting/health',r => r.fulfill({json:{status:'ok'}}))
  await context.route(host+'/betting/ready',r => r.fulfill({json:{status:'unavailable'},status:503}))
  await page.goto('/betting/service')
  await expect(page.getByText('Not ready',{exact:true})).toBeVisible()
  let status = 503
  await context.route(host+'/api/admin/bets?*',r => r.fulfill({ status,json:{code:status===401?'SESSION_REVOKED':'SERVICE_UNAVAILABLE'} }))
  await page.goto('/betting/bets')
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable')
  status = 401
  await page.getByRole('button',{name:'Refresh'}).click()
  await expect(page).toHaveURL(/login/)
})
