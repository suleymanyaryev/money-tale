import type { ListedCommand } from '@/shared/commands/commands'

/** Registered by the link to the debts of a person. */
export const personDebtsKey: ListedCommand = {
  id: 'person-debts',
  title: 'Open the debts of the person',
  shortcut: 'prefix j',
  group: 'Lists',
  shortcutPage: '/lists/people',
  panes: ['list', 'form'],
}
