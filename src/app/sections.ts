import { List, Settings, Tags, Wallet, type LucideIcon } from 'lucide-react'
import type { FileRouteTypes } from '@/routeTree.gen'

export interface Section {
  to: FileRouteTypes['to']
  title: string
  icon: LucideIcon
  shortcut: string
}

/** Drives the sidebar, the phone tabs and the palette. Add a section once its page is useful. */
export const sections: Section[] = [
  { to: '/', title: 'Transactions', icon: List, shortcut: 't' },
  { to: '/wallets', title: 'Wallets', icon: Wallet, shortcut: 'w' },
  { to: '/categories', title: 'Categories', icon: Tags, shortcut: 'c' },
  { to: '/settings', title: 'Settings', icon: Settings, shortcut: 's' },
]
