import { z } from 'zod'

export const statuses = ['CREATED','BETTING_OPEN','BETTING_CLOSED','RUNNING','CRASHED','SETTLED'] as const
const time = z.string().datetime({ offset: true })
const id = z.number().int().safe().positive()
const decimal = z.string().regex(/^-?\d+(\.\d+)?$/)
const fields = z.object({
  id, round_number: id, status: z.enum(statuses), created_at: time,
  betting_opened_at: time.nullish(), betting_closes_at: time.nullish(),
  started_at: time.nullish(), ended_at: time.nullish(),
  crash_point: z.string().regex(/^\d{1,32}(\.\d+)?$/).nullish(),
})
export const round = fields.transform(row => ({
  ...row, crash_point: ['CRASHED','SETTLED'].includes(row.status) ? row.crash_point : undefined,
}))
export const history = z.object({
  items: z.array(round), total: z.number().int().nonnegative(), page: id, page_size: id,
})
export const completed = z.array(round.refine(row => row.status === 'SETTLED'))
export const adminDetail = z.object({
  round, bets: z.object({ total: z.number().int().nonnegative() }).optional(),
  totals: z.object({ wagered: decimal, payouts: decimal, ggr: decimal }).optional(),
})
export const evidence = fields.extend({
  status: z.literal('SETTLED'), server_seed_hash: z.string().min(1),
  server_seed: z.string().nullish(), client_seed: z.string().nullish(),
  nonce: z.number().int().safe().nonnegative().nullish(),
})
export const verdict = z.object({ verified: z.boolean(), message: z.string() })
export type Round = z.infer<typeof round>
