import { z } from 'zod'

export const resources = ['bets','auto-bets','auto-cashouts'] as const
export type Resource = typeof resources[number]
export const statuses = ['ACTIVE','CANCELLED','CASHED_OUT','LOST'] as const
const id = z.number().int().safe().positive()
const amount = z.string().regex(/^\d{1,16}(\.\d{1,2})?$/)
const multiplier = z.string().regex(/^\d{1,10}(\.\d{1,4})?$/)
const timestamp = z.string().datetime({ offset: true })

const base = z.object({
  id, user_id: id, round_id: id, username: z.string().nullable(),
  bet_number: z.union([z.literal(1),z.literal(2)]),
  amount, status: z.enum(statuses), placed_at: timestamp,
  currency: z.literal('RWF').optional(),
})
const bets = base.extend({
  payout: amount, cashout_multiplier: multiplier.nullable(), cashed_out_at: timestamp.nullable(),
})
const rows = {
  bets,
  'auto-bets': base.extend({ auto_cashout_multiplier: multiplier.nullable() }),
  'auto-cashouts': bets.extend({ auto_cashout_multiplier: multiplier, cashout_source: z.string().nullable() }),
}
export type Bet = z.infer<typeof base> & Partial<z.infer<typeof bets>> & {
  auto_cashout_multiplier?: string | null
  cashout_source?: string | null
}

export function reportSchema(resource: Resource) {
  return z.object({ items: z.array(rows[resource]), total: z.number().int().nonnegative(),
    page: id, page_size: id.max(100) })
}
