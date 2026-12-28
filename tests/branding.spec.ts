import { expect, test } from '@playwright/test'
import { fixture } from './fixture'

test('AviCore branding across themes and navigation sizes', async ({ page, context }) => {
  const state = await fixture(context)
  await page.goto('/login')
  await expect(page).toHaveTitle('AviCore | Operations Platform')
  const logo = page.locator('header img:visible')
  await expect(logo).toHaveAttribute('alt', 'AviCore Operations Platform')
  const favicon = page.locator('link[type="image/svg+xml"]')
  expect(await favicon.evaluate(async element => {
    const icon = new Image()
    icon.src = (element as HTMLLinkElement).href
    await icon.decode()
    return icon.naturalWidth
  })).toBeGreaterThan(0)
  const source = await logo.getAttribute('src')
  await page.getByLabel('light mode', { exact: true }).click()
  await expect(logo).not.toHaveAttribute('src', source!)
  await page.getByLabel('Theme: light').click()
  await page.getByRole('menuitemradio', { name: 'system' }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(logo).toHaveAttribute('src', source!)
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(logo).toBeVisible()
  state.valid = true
  state.user.permissions.push('reports.view')
  await page.route('**/api/admin/analytics?*', route => {
    const start = Date.parse(new URL(route.request().url()).searchParams.get('from')!)
    const daily = [12, 19, 14, 25, 22, 29, 31].map((n, i) => ({
      day: new Date(start + i * 86400000).toISOString(), wagered: n * 1000,
      payouts: n * 800, ggr: n * 200, active_players: n % 8 + 2, bet_count: n * 10,
    }))
    return route.fulfill({ json: { daily, total_wagered: 152000, total_payouts: 121600,
      ggr: 30400, house_margin_percent: 20, rtp_percent: 80, active_players: 9,
      bet_count: 1520, deposits: 94000, withdrawals: 49000 } })
  })
  await page.goto('/dashboard')
  await page.getByLabel('Open navigation').click()
  const sidebar = page.locator('.sidebar:visible img')
  await expect(sidebar).toHaveAttribute('alt', 'AviCore Operations Platform')
  await page.keyboard.press('Escape')
  for (const width of [768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(sidebar).toHaveCount(1)
    expect(await sidebar.evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      return img.width
    })).toBe(178)
  }
  await page.getByText('Payout health').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const theme of ['light', 'dark']) {
    await page.getByLabel(theme + ' mode', { exact: true }).click()
    await page.screenshot({ path: 'docs/screenshots/dashboard-' + theme + '.png', animations: 'disabled' })
  }
  await page.getByLabel('Collapse sidebar').click()
  await expect(page.getByLabel('Expand sidebar').locator('img')).toBeVisible()
  await page.screenshot({ path: 'docs/screenshots/dashboard-collapsed.png', animations: 'disabled' })
  await page.getByLabel('Expand sidebar').click()
  await expect(sidebar).toHaveAttribute('alt', 'AviCore Operations Platform')
})
