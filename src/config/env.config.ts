import { envSchema } from '@/schemas/env.schema'

export const env = envSchema.parse({
  apiUrl: import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL,
  wsUrl: import.meta.env.VITE_WS_URL,
})
