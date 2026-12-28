import { z } from 'zod'

const positiveInteger = z.number().int().safe().positive()
const decimalString = z.string().regex(/^[0-9]{1,32}\.[0-9]{2}$/)
const utcTimestamp = z.string().datetime()

const common = {
  timestamp: utcTimestamp,
  round_id: positiveInteger,
  round_number: positiveInteger,
}

const opened = z.object({
  ...common,
  type: z.literal('ROUND_OPENED'),
  betting_closes_at: utcTimestamp.optional(),
  seconds_remaining: z.number().int().nonnegative().optional(),
}).strict().refine(event =>
  (event.betting_closes_at === undefined) === (event.seconds_remaining === undefined),
)

const countdown = z.object({
  ...common,
  type: z.literal('COUNTDOWN'),
  betting_closes_at: utcTimestamp,
  seconds_remaining: z.number().int().nonnegative(),
}).strict()

const started = z.object({
  ...common,
  type: z.literal('ROUND_STARTED'),
  multiplier: decimalString,
  betting_closes_at: utcTimestamp.optional(),
}).strict()

const multiplierUpdate = z.object({
  ...common,
  type: z.literal('MULTIPLIER_UPDATE'),
  multiplier: decimalString,
}).strict()

const crashed = z.object({
  ...common,
  type: z.literal('ROUND_CRASHED'),
  crash_point: decimalString,
  betting_closes_at: utcTimestamp.optional(),
}).strict()

const settled = z.object({
  ...common,
  type: z.literal('ROUND_SETTLED'),
  betting_closes_at: utcTimestamp.optional(),
}).strict()

const betPlaced = z.object({
  ...common,
  type: z.literal('BET_PLACED'),
  bet_id: positiveInteger,
  amount: decimalString,
}).strict()

const betCancelled = z.object({
  ...common,
  type: z.literal('BET_CANCELLED'),
  bet_id: positiveInteger,
  amount: decimalString,
}).strict()

const betCashedOut = z.object({
  ...common,
  type: z.literal('BET_CASHED_OUT'),
  bet_id: positiveInteger,
  multiplier: decimalString,
  payout: decimalString,
}).strict()

export const realtimeEventSchema = z.union([
  opened,
  countdown,
  started,
  multiplierUpdate,
  crashed,
  settled,
  betPlaced,
  betCancelled,
  betCashedOut,
])

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>

const roundSchema = z.object({
  id: positiveInteger,
  round_number: positiveInteger,
  status: z.enum(['CREATED', 'BETTING_OPEN', 'BETTING_CLOSED', 'RUNNING', 'CRASHED', 'SETTLED']),
  betting_opened_at: utcTimestamp.nullish(),
  started_at: utcTimestamp.nullable().optional(),
  ended_at: utcTimestamp.nullable().optional(),
  betting_closes_at: utcTimestamp.nullable().optional(),
})

export const gameSnapshotSchema = z.object({
  seconds_remaining: z.number().int().nonnegative(),
  phase: z.string(),
  running: roundSchema.nullable(),
  upcoming: roundSchema.nullable(),
  current_multiplier: decimalString.optional(),
  server_time: utcTimestamp,
})

export type GameSnapshot = z.infer<typeof gameSnapshotSchema>

export function parseRealtimeMessage(data: unknown): RealtimeEvent | null {
  if (typeof data !== 'string') return null

  let value: unknown
  try {
    value = JSON.parse(data)
  } catch {
    return null
  }

  const parsed = realtimeEventSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
