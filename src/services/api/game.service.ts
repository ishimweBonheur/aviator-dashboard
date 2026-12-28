import { z } from 'zod'
import { http } from '@/services/api/http.service'
import { gameSnapshotSchema } from '@/types/realtime.types'
import { adminDetail, completed, evidence, history, round, verdict } from '@/schemas/game.schema'

const root = '/api/game/rounds'
export const validId = (id: string) => /^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id))

async function read<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal, params?: object) {
  const { data } = await http.get<unknown>(path, { signal, params })
  return schema.parse(data)
}

export const readPublicGameSnapshot = (signal?: AbortSignal) => read(root + '/current', gameSnapshotSchema, signal)
export const readCurrent = (signal: AbortSignal) => read('/api/admin/game/current', gameSnapshotSchema, signal)
export const readHistory = (params: object, signal: AbortSignal) => read('/api/admin/rounds', history, signal, params)
export const readCompleted = (signal: AbortSignal) => read(root, completed, signal)
export const readRound = (id: string, signal: AbortSignal) =>
  read(root + '/' + id, round.refine(row => String(row.id) === id), signal)
export const readDetail = (id: string, signal: AbortSignal) =>
  read('/api/admin/rounds/' + id, adminDetail.refine(row => String(row.round.id) === id), signal)
export const readEvidence = (id: string, signal: AbortSignal) =>
  read(root + '/' + id + '/fairness', evidence.refine(row => String(row.id) === id), signal)
export const verify = (id: string, signal: AbortSignal) => read(root + '/' + id + '/verify', verdict, signal)

export async function probe(kind: 'health' | 'ready', signal: AbortSignal, service: 'game' | 'betting') {
  const start = performance.now()
  const { data, status } = await http.get<unknown>('/' + service + '/' + kind, {
    signal, validateStatus: code => code === 200 || (kind === 'ready' && code === 503),
  })
  const expected = kind === 'health' ? 'ok' : status === 503 ? 'unavailable' : 'ready'
  z.object({ status: z.literal(expected) }).parse(data)
  return { ok: status === 200, ms: Math.round(performance.now() - start), checked: Date.now() }
}
