import type { LoginValues, SignupValues } from '@/types/auth.types'
import { http } from '@/services/api/http.service'
import { credentials, loginResponse, session } from '@/schemas/auth.schema'

export async function login(input: LoginValues) {
  const { data } = await http.post<unknown>('/api/auth/login', credentials.parse(input))
  return loginResponse.parse(data)
}

export async function currentUser({ signal }: { signal: AbortSignal }) {
  const { data } = await http.get<unknown>('/api/auth/me', { signal })
  return session.parse(data).user
}

export async function createAccount({ fullName, email, password, phone, role }: SignupValues) {
  const [first, ...rest] = fullName.split(/\s+/)
  const fields = { first_name: first, last_name: rest.join(' '), email, password, phone: phone || undefined }
  const response = role === 'USER'
    ? await http.post('/api/auth/register', fields)
    : role === 'ADMIN'
      ? await http.post('/api/admin/users/admins', fields)
      : await http.post('/api/admin/staff', { ...fields, role })
  if (response.status !== 201) throw new Error('Unexpected creation response')
  const user = session.parse(response.data).user
  return { id: user.id, role: user.role }
}
