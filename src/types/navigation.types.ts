import type { LucideIcon } from 'lucide-react'

export type Page = {
  path: string
  label: string
  resource: string
  permissions: string[]
  pagination?: 'page' | 'after' | 'before'
}
export type Item = { icon: LucideIcon } & (Page | { label: string; children: Page[] })
export type Group = { title: string; items: Item[] }
