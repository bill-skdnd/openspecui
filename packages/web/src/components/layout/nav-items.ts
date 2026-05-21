import type { NavLabelKey } from '@/lib/i18n/schema'
import {
  Archive,
  FileCode2,
  FileText,
  GitBranch,
  LayoutDashboard,
  Settings,
  SlidersHorizontal,
  Terminal,
  type LucideIcon,
} from 'lucide-react'

/** Valid top-level routes in the application */
export type AppRoute =
  | '/dashboard'
  | '/config'
  | '/git'
  | '/specs'
  | '/changes'
  | '/archive'
  | '/settings'
  | '/terminal'

export interface NavItem {
  to: AppRoute
  icon: LucideIcon
  labelKey: NavLabelKey
  /** Which area this tab defaults to */
  defaultArea: 'main' | 'bottom'
}

/** All navigation items — single source of truth */
export const allNavItems: NavItem[] = [
  { to: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard', defaultArea: 'main' },
  { to: '/config', icon: SlidersHorizontal, labelKey: 'config', defaultArea: 'main' },
  { to: '/git', icon: FileCode2, labelKey: 'git', defaultArea: 'bottom' },
  { to: '/specs', icon: FileText, labelKey: 'specs', defaultArea: 'main' },
  { to: '/changes', icon: GitBranch, labelKey: 'changes', defaultArea: 'main' },
  { to: '/archive', icon: Archive, labelKey: 'archive', defaultArea: 'main' },
  { to: '/settings', icon: Settings, labelKey: 'settings', defaultArea: 'main' },
  { to: '/terminal', icon: Terminal, labelKey: 'terminal', defaultArea: 'bottom' },
]

/** Main nav items (legacy compat) */
export const navItems: NavItem[] = allNavItems.filter(
  (i) => i.defaultArea === 'main' && i.to !== '/settings'
)

/** Mobile tabbar items — all main + terminal */
export const mobileNavItems: NavItem[] = allNavItems.filter((i) => i.to !== '/settings')

export const settingsItem: NavItem = allNavItems.find((i) => i.to === '/settings')!
