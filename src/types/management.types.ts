export type AccountChange =
  | { role: string }
  | { status: string; reason: string }
  | { direction: string; amount: string; reason: string; reference: string }
