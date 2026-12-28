import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { fixture, submitLogin } from './fixture'

test('validation, invalid credentials, remember me, deep link, reload and profile', async ({ context, page }) => {
  const state = await fixture(context)
  await page.goto('/players')
  await expect(page.getByRole('heading',{ name:'Welcome back' })).toBeVisible()
  await expect(page.getByText(/forgot password|sign up/i)).toHaveCount(0)
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByText('Enter a valid email address.')).toBeVisible()
  expect(state.logins).toBe(0)
  state.failedLogin = true
  await submitLogin(page,state.user.email)
  await expect(page.getByText('Check your email and password.')).toBeVisible()
  state.failedLogin = false
  await page.getByLabel('Remember me').check()
  await submitLogin(page,state.user.email)
  await expect(page).toHaveURL(/players$/)
  expect(state.remember).toBe(true)
  expect(state.refreshes).toBe(1)
  await page.reload()
  await expect(page.getByRole('heading',{name:'Players'}).first()).toBeVisible()
  expect(state.refreshes).toBe(2)
  await page.getByRole('button',{name:'Account menu'}).click()
  await page.getByRole('menuitem',{name:'My profile'}).click()
  await expect.poll(()=>state.me).toBe(1)
  expect(await page.evaluate(()=>[...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(key=>key!=='aviator-theme'))).toEqual([])
})

test('permission routes and player rejection', async ({context,page}) => {
  const state = await fixture(context)
  state.valid = true
  await page.goto('/roles')
  await expect(page.getByText('Access denied')).toBeVisible()
  await expect(page.getByText('Access control')).toHaveCount(0)
  state.user.role = 'USER'
  await page.reload()
  await expect(page.getByText('Administration access required')).toBeVisible()
  await expect(page.locator('aside')).toHaveCount(0)
})

test('active sessions and confirmation before revoking all devices', async ({context,page}) => {
  const state = await fixture(context)
  state.valid = true
  await page.goto('/sessions')
  await expect(page.getByText('Current',{exact:true})).toBeVisible()
  await page.getByText('Sign out from all devices').click()
  await page.getByText('Cancel').click()
  expect(state.logoutAll).toBe(0)
  await page.getByText('Sign out from all devices').click()
  await page.getByText('Confirm sign out').click()
  await expect(page).toHaveURL(/login$/)
  expect(state.logoutAll).toBe(1)
})

test('two tabs serialize rotation, failed logout locks both and retries', async ({context,page}) => {
  const state = await fixture(context)
  state.valid=true
  state.delay=250
  const other=await context.newPage()
  await Promise.all([page.goto('/sessions'),other.goto('/sessions')])
  for (const tab of [page,other]) await expect(tab.getByText('Current',{exact:true})).toBeVisible()
  expect(state.max).toBe(1)
  expect(state.refreshes).toBe(2)
  state.logoutFailure=true
  await page.getByRole('button',{name:'Account menu'}).click()
  await page.getByRole('menuitem',{name:'Sign out',exact:true}).click()
  for (const tab of [page,other]) await expect(tab.getByText('Retry sign out')).toBeVisible()
  await page.reload()
  state.logoutFailure=false
  await page.getByText('Retry sign out').click()
  for (const tab of [page,other]) await expect(tab).toHaveURL(/login$/)
  expect(state.refreshes).toBe(2)
})

test('service outage keeps the requested route retryable', async ({context,page}) => {
  const state=await fixture(context)
  state.unavailable=true
  state.valid=true
  await page.goto('/sessions')
  await expect(page.getByText('Session service unavailable')).toBeVisible()
  await expect(page.locator('aside')).toHaveCount(0)
  state.unavailable=false
  await page.getByText('Retry').click()
  await expect(page.getByText('Current',{exact:true})).toBeVisible()
})

test('concurrent reads renew once, never loop or replay financial changes', async ({context,page}) => {
  const state=await fixture(context)
  state.valid=true
  state.delay=200
  await page.goto('/sessions')
  await expect(page.getByText('Current',{exact:true})).toBeVisible()
  state.code='ACCESS_TOKEN_EXPIRED'
  await page.evaluate(async () => {
    const path='/src/services/api/http.service.ts'
    const {http}=await import(path)
    await Promise.allSettled([http.get('/api/admin/overview'),http.get('/api/admin/overview'),
      http.post('/api/admin/users/9/wallet-adjustments',{})])
  })
  expect(state.refreshes).toBe(2)
  expect(state.reads).toBe(4)
  expect(state.financial).toBe(1)
  state.code='INSUFFICIENT_PERMISSIONS'
  await page.goto('/dashboard')
  await expect.poll(()=>state.reads).toBe(5)
  await expect.poll(()=>state.me).toBe(1)
  expect(state.refreshes).toBe(3)
})

test('logout during rotation cannot restore the user',async ({page,context})=>{
  const state=await fixture(context)
  state.valid=true
  await page.goto('/sessions')
  await expect(page.getByText('Current',{exact:true})).toBeVisible()
  state.delay=800
  await page.evaluate(async()=>{
    const path='/src/services/auth/session.service.ts'
    const {refresh}=await import(path)
    void refresh().catch(()=>{})
  })
  await expect.poll(()=>state.active).toBe(1)
  await page.getByRole('button',{name:'Account menu'}).click()
  await page.getByRole('menuitem',{name:'Sign out',exact:true}).click()
  await expect(page).toHaveURL(/login$/)
  await expect(page.getByText('Welcome back')).toBeVisible()
  expect(state.valid).toBe(false)
})

for (const idle of [true,false]) test(idle?'idle deadline':'absolute deadline',async({page,context})=>{
  const state=await fixture(context)
  state.valid=true
  state.session[idle?'idle_expires_at':'expires_at']=new Date(Date.now()+45000).toISOString()
  await page.clock.install()
  await page.goto('/sessions')
  await expect(page.getByText('Session ending soon')).toBeVisible()
  await page.clock.fastForward(46000)
  await expect(page.getByText(idle?/signed out due to inactivity/:/session expired/i)).toBeVisible({timeout:8000})
  expect(state.refreshes).toBe(1)
})

test('revocation is terminal',async({page,context})=>{
  const state=await fixture(context)
  state.valid=true
  state.code='SESSION_REVOKED'
  await page.goto('/dashboard')
  await expect(page.getByText(/session was revoked/i)).toBeVisible()
  expect(state.refreshes).toBe(1)
})

test('proactive renewal respects activity',async({page,context})=>{
  const state=await fixture(context)
  state.valid=true
  await page.clock.install()
  state.access=new Date(Date.now()+50000).toISOString()
  await page.goto('/sessions')
  await expect(page.getByText('Current',{exact:true})).toBeVisible()
  state.access=new Date(Date.now()+900000).toISOString()
  await page.clock.fastForward(24000)
  expect(state.refreshes).toBe(1)
  await page.keyboard.press('Tab')
  await page.clock.fastForward(3000)
  await expect.poll(()=>state.refreshes,{timeout:8000}).toBe(2)
})

test('player registration sends no privileges or confirmation and keeps staff session',async({page,context})=>{
  const state=await fixture(context)
  state.valid=true
  await page.goto('/players')
  await page.getByRole('button',{name:'Create player'}).click()
  await expect(page.getByLabel('Staff role')).toHaveCount(0)
  const password=randomUUID()+'Aa1!'
  for(const [field,value] of Object.entries({first_name:'Test',last_name:'Person',email:state.user.email,password,confirmPassword:password})){
    await page.locator('input[name='+field+']').fill(value)
  }
  await page.getByRole('button',{name:'Create account'}).click()
  await expect(page.getByText('Registration request accepted.')).toBeVisible()
  expect(state.registerKeys).toEqual(['email','first_name','last_name','password'])
  await page.getByText('Done').click()
  await expect(page).toHaveURL(/players$/)
})

test('login and signup screenshots in both themes and narrow layout',async({page,context})=>{
  const state=await fixture(context)
  for(const theme of ['light','dark']){
    state.valid=false
    await page.goto('/login')
    await page.getByRole('button',{name:theme+' mode'}).click()
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:'docs/screenshots/login-'+theme+'.png',animations:'disabled'})
    state.valid=true
    await page.goto('/staff?create=1')
    await page.getByLabel('First name').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:'docs/screenshots/signup-'+theme+'.png',animations:'disabled'})
    await page.setViewportSize({width:375,height:700})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.setViewportSize({width:1440,height:900})
  }
})
