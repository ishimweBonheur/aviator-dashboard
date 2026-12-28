import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

// Only use with the disposable identity-test gateway, never the main database.
test('migrated test gateway: browser cookie, rotation, player denial and revocation', async ({ page, context }) => {
  test.skip(process.env.AVIATOR_TEST_GATEWAY !== 'isolated')
  const origin = 'http://localhost:27100'
  await page.goto('/login')
  await expect(page.getByText('Welcome back')).toBeVisible()
  const email = randomUUID() + '@example.invalid'
  const password = randomUUID() + 'Qa1!'
  const registration = await page.evaluate(async ({ origin, email, password }) => {
    const response = await fetch(origin + '/api/auth/register', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ first_name: 'Browser', last_name: 'Check', email, password }),
    })
    return response.status === 201 && (await response.json()).status === 'accepted'
  }, { origin, email, password })
  expect(registration).toBe(true)
  await page.getByLabel('Email address').fill(email)
  await page.locator('input[name=password]').fill(password)
  await page.getByLabel('Remember me').check()
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByText('Administration access required')).toBeVisible()
  const other = await context.newPage()
  await Promise.all([page.reload(), other.goto('/dashboard')])
  for (const tab of [page,other]) {
    await expect(tab.getByText('Administration access required')).toBeVisible()
    const checked = await tab.evaluate(async () => {
      const session = '/src/services/auth/session.service.ts'
      const service = '/src/services/auth/auth.service.ts'
      await (await import(session)).syncProfile()
      const sessions = await (await import(service)).listSessions({signal:new AbortController().signal})
      return sessions.some((entry:{current:boolean;remember_me:boolean}) => entry.current && entry.remember_me)
    })
    expect(checked).toBe(true)
  }
  await page.getByRole('button',{name:'Sign out'}).click()
  for (const tab of [page,other]) await expect(tab.getByText('Welcome back')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Welcome back')).toBeVisible()
  await page.getByLabel('Email address').fill(email)
  await page.locator('input[name=password]').fill(password)
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByText('Administration access required')).toBeVisible()
  await page.evaluate(async () => {
    const path = '/src/services/auth/session.service.ts'
    await (await import(path)).signOut('all')
  })
  await expect(page.getByText('Welcome back')).toBeVisible()
})
