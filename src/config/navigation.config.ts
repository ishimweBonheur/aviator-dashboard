import { LayoutDashboard, Users, ShieldCheck, Activity, ChartNoAxesCombined, UserRound, History, Ticket, Wallet, CreditCard } from 'lucide-react'
import type { Group, Page } from '@/types/navigation.types'

function page(label: string, resource: string, permission: string, pagination?: Page['pagination']): Page {
  return { label, path: '/' + resource, resource, permissions: [permission], pagination }
}

export const sessions = { ...page('Active sessions', 'sessions', 'profile.view'), permissions: [] }

export const profile = { ...page('My profile', 'profile', 'profile.view'), icon: UserRound }

const groups: Group[] = [
  { title: 'Workspace', items: [
    { ...page('Dashboard', 'overview', 'dashboard.view'), path: '/dashboard', icon: LayoutDashboard },
    { ...page('Admin session', 'session', 'dashboard.view'), icon: UserRound },
    { ...page('Analytics', 'analytics', 'reports.view'), icon: ChartNoAxesCombined },
  ] },
  { title: 'Operations', items: [
    { label: 'Game monitoring', icon: History, children: [
      page('Live game', 'game/current', 'rounds.view'),
      page('Engine status', 'game/status', 'rounds.view'),
      page('Rounds', 'rounds', 'rounds.view', 'page'),
    ] },
    { label: 'Betting', icon: Ticket, children: [
      page('Bets', 'bets', 'reports.view', 'page'),
      page('Auto bets', 'auto-bets', 'reports.view', 'page'),
      page('Auto cashouts', 'auto-cashouts', 'reports.view', 'page'),
    ] },
    { label: 'Payments', icon: CreditCard, children: [
      page('Financial overview', 'payments/summary', 'payments.summary'),
      page('Deposits', 'deposits', 'payments.review', 'page'),
      page('Withdrawals', 'withdrawals', 'payments.review', 'page'),
    ] },
    { ...page('Transactions', 'wallet-transactions', 'payments.review', 'page'), path: '/transactions', icon: Wallet },
  ] },
  { title: 'Administration', items: [
    { label: 'Users', icon: Users, children: [
      { ...page('Players', 'users', 'players.view', 'after'), path: '/players', permissions: ['players.view', 'players.summary'] },
      page('Staff', 'staff', 'staff.manage', 'after'),
    ] },
    { label: 'Access control', icon: ShieldCheck, children: [
      page('Roles', 'roles', 'permissions.manage'),
      page('Permissions', 'permissions', 'permissions.manage'),
      page('Permission history', 'permissions/audit', 'audit.view', 'before'),
    ] },
    { ...page('System configuration', 'config', 'config.manage'), icon: ShieldCheck },
    { ...page('Audit logs', 'audit-logs', 'audit.view', 'page'), icon: Activity },
  ] },
]

export const pages: Page[] = groups.flatMap(group =>
  group.items.flatMap(item => 'children' in item ? item.children : [item])
)

export function canView(page: Page, permissions: string[]) {
  return !page.permissions.length || page.permissions.some(code => permissions.includes(code))
}

export function visibleGroups(permissions: string[]) {
  return groups.map(group => ({
    ...group,
    items: group.items.map(item => 'children' in item
      ? { ...item, children: item.children.filter(child => canView(child, permissions)) }
      : item
    ).filter(item => 'children' in item ? item.children.length > 0 : canView(item, permissions)),
  })).filter(group => group.items.length)
}
