import {
  ChartColumn,
  HandCoins,
  List,
  ListTree,
  Package,
  Settings,
  Tags,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Shortcut } from '@/shared/commands/shortcut'
import type { FileRouteTypes } from '@/routeTree.gen'

export interface Section {
  to: FileRouteTypes['to']
  title: string
  icon: LucideIcon
  shortcut: Shortcut
  /** False marks the section current on its child routes too. */
  exact?: false
}

/** Drives the sidebar, the phone tabs and the palette. Add a section once its page is useful. */
export const sections: Section[] = [
  { to: '/', title: 'Transactions', icon: List, shortcut: 'prefix t' },
  { to: '/wallets', title: 'Wallets', icon: Wallet, shortcut: 'prefix w' },
  { to: '/debts', title: 'Debts', icon: HandCoins, shortcut: 'prefix d' },
  { to: '/reports', title: 'Reports', icon: ChartColumn, shortcut: 'prefix f' },
  { to: '/categories', title: 'Categories', icon: Tags, shortcut: 'prefix c' },
  { to: '/items', title: 'Items', icon: Package, shortcut: 'prefix i' },
  { to: '/lists', title: 'Lists', icon: ListTree, shortcut: 'prefix l', exact: false },
  { to: '/settings', title: 'Settings', icon: Settings, shortcut: 'prefix s' },
]
