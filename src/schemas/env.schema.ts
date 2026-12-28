import { z } from 'zod'

export const envSchema = z.object({
  apiUrl: z.url({ protocol: /^https?$/ }).default('http://localhost:7100'),
  wsUrl: z.url({ protocol: /^wss?$/ }).default('ws://localhost:7100/ws'),
})
