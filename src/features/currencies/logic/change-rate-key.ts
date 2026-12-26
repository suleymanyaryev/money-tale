import type { ListedCommand } from '@/shared/commands/commands'

/** Registered by the first rate card. */
export const changeRateKey: ListedCommand = {
  id: 'change-rate',
  title: 'Change the first rate',
  shortcut: 'prefix e',
  group: 'Settings',
  shortcutPage: '/settings',
}
