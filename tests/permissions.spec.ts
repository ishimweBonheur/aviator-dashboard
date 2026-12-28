import { test, expect } from '@playwright/test'
import { permissionsFor } from '../src/utils/permissions'
import { credentials, signup } from '../src/schemas/auth.schema'

test('roles do not imply permissions', () => {
  const access = permissionsFor({ role: 'ADMIN', permissions: ['reports.view'] })
  expect(access.hasRole('ADMIN')).toBe(true)
  expect(access.hasPermission('staff.manage')).toBe(false)
  expect(access.hasAnyPermission(['reports.view','staff.manage'])).toBe(true)
  expect(access.hasAllPermissions(['reports.view','staff.manage'])).toBe(false)
})

test('form schemas reject missing fields and privilege injection', () => {
  expect(credentials.safeParse({ email: '', password: '' }).success).toBe(false)
  expect(signup.shape.role.safeParse('ROOT').success).toBe(false)
})
