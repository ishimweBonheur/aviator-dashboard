import type { SignupValues } from '@/types/auth.types'
import { http } from '@/services/api/http.service'
import { gateway } from '@/services/api/gateway'
import { apiError } from '@/services/api/ApiError'
import { accepted, account, sessionsResponse } from '@/schemas/auth.schema'

const registration = gateway()

export async function listSessions({ signal }: { signal: AbortSignal }) {
  const { data } = await http.get('/api/auth/sessions', { signal })
  return sessionsResponse.parse(data).sessions
}

export async function createAccount({ first_name, last_name, email, password, phone, role }: SignupValues) {
  const fields = { first_name, last_name, email, password, phone: phone || undefined }
  if (role === 'USER') {
    try {
      const { data } = await registration.post('/api/auth/register', fields)
      return accepted.parse(data)
    } catch (error) { throw apiError(error) }
  }
  const response = role === 'ADMIN'
    ? await http.post('/api/admin/users/admins', fields)
    : await http.post('/api/admin/staff', { ...fields, role })
  if (response.status !== 201) throw new Error('Unexpected creation response')
  const user = account.parse(response.data.user)
  return { id: user.id, role: user.role }
}
