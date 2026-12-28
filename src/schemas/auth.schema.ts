import { z } from 'zod'

const email = z.string().trim().email('Enter a valid email address.')
const withinLimit = (value: string) => new TextEncoder().encode(value).length <= 72
export const credentials = z.object({
  email,
  remember_me: z.boolean(),
  password: z.string().min(1, 'Enter your password.').refine(withinLimit, 'Use at most 72 bytes.'),
})

export const requirements = [
  { label: '10 or more characters', test: (v: string) => [...v].length >= 10 },
  { label: 'Upper and lowercase', test: (v: string) => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v) },
  { label: 'One number', test: (v: string) => /\p{Nd}/u.test(v) },
  { label: 'One symbol', test: (v: string) => /[\p{P}\p{S}]/u.test(v) },
]

const personName = z.string().trim().refine(value =>
  [...value].length <= 80 && /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(value), 'Enter a name up to 80 characters.')

export const signup = z.object({
  first_name: personName,
  last_name: personName,
  email,
  role: z.enum(['OPERATOR', 'MANAGER', 'ADMIN', 'USER']),
  phone: z.string().trim().regex(/^(?:\+[1-9]\d{7,14})?$/, 'Use an international number starting with +.'),
  password: credentials.shape.password.refine(value => requirements.every(rule => rule.test(value)), 'Meet all password requirements.'),
  confirmPassword: z.string().min(1, 'Confirm the password.'),
}).refine(input => input.password === input.confirmPassword, {
  path: ['confirmPassword'], message: 'Passwords do not match.',
})

export const account = z.object({
  id: z.number(),
  email: z.string(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  status: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).nullable().transform(value => value ?? []),
}).transform(user => {
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email
  return { ...user, name, initials: name.split(' ').slice(0, 2).map(word => word[0]).join('').toUpperCase() }
})
const timestamp = z.iso.datetime({ offset: true })
export const session = z.object({
  id: z.string().min(1), device: z.string(), browser: z.string(), remember_me: z.boolean(),
  created_at: timestamp, last_activity_at: timestamp, expires_at: timestamp,
  idle_expires_at: timestamp, current: z.boolean(),
})
export const profileResponse = z.object({ user: account, session, full_name: z.string().optional() })
export const loginResponse = z.object({
  token: z.string().min(1), access_expires_at: timestamp, session, user: account,
})
export const sessionsResponse = z.object({ sessions: z.array(session) })
export const accepted = z.object({ status: z.literal('accepted') })
