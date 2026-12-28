import { http } from '@/services/api/http.service'
import { reportSchema, type Resource } from '@/schemas/betting.schema'

export type BetParams = {
  page: number
  page_size: number
  user_id?: string
  round_id?: string
  status?: string
  from?: string
  to?: string
}

export async function readBets(resource: Resource, params: BetParams, signal: AbortSignal) {
  const { data } = await http.get<unknown>('/api/admin/' + resource, { params, signal })
  return reportSchema(resource).parse(data)
}
