import type { ListedCommand } from '@/shared/commands/commands'

/** Registered by the form that has the button. */
export const emptyFieldKey: ListedCommand = {
  id: 'empty-field',
  title: 'Selected transactions: empty the field',
  shortcut: 'prefix h',
  shortcutPage: '/',
}
export const deselectRefusedKey: ListedCommand = {
  id: 'deselect-refused',
  title: 'Selected transactions: deselect those that refused',
  shortcut: 'prefix g',
  shortcutPage: '/',
}
export const clearSearchKey: ListedCommand = {
  id: 'clear-search',
  title: 'Advanced search: clear all',
  shortcut: 'prefix z',
  shortcutPage: '/',
}
