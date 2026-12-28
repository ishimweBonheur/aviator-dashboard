import { z } from 'zod'

const email = z.string().trim().email('Enter a valid email address.')
const withinLimit = (value: string) => new TextEncoder().encode(value).length <= 72
export const credentials = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').refine(withinLimit, 'Use at most 72 bytes.'),
})

export const requirements = [
  { label: '10 or more characters', test: (v: string) => [...v].length >= 10 },
  { label: 'Upper and lowercase', test: (v: string) => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v) },
  { label: 'One number', test: (v: string) => /\p{Nd}/u.test(v) },
  { label: 'One symbol', test: (v: string) => /[\p{P}\p{S}]/u.test(v) },
]

export const signup = credentials.extend({
  role: z.enum(['OPERATOR', 'MANAGER', 'ADMIN', 'USER']),
  phone: z.string().trim().regex(/^(?:\+[1-9]\d{7,14})?$/, 'Use an international number starting with +.'),
  fullName: z.string().trim().refine(value => {
    const [first, ...rest] = value.split(/\s+/)
    return [first, rest.join(' ')].every(name =>
      [...name].length <= 80 && /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(name))
  }, 'Enter a first and last name, up to 80 characters each.'),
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
export const session = z.object({ user: account })
export const loginResponse = session.extend({ token: z.string().min(1) })
