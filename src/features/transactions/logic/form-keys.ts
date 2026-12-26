import type { ListedCommand } from '@/shared/commands/commands'

/** Registered by the component that has the button. */
export const emptyFieldKey: ListedCommand = {
  id: 'empty-field',
  title: 'Selected transactions: empty the field',
  shortcut: 'prefix h',
  shortcutPage: '/',
  panes: ['selection'],
}
export const examplesKey: ListedCommand = {
  id: 'examples',
  title: 'Quick line: show or hide the examples',
  shortcut: 'prefix h',
  shortcutPage: '/',
  panes: ['quick line'],
}
export const deselectRefusedKey: ListedCommand = {
  id: 'deselect-refused',
  title: 'Selected transactions: deselect those that refused',
  shortcut: 'prefix g',
  shortcutPage: '/',
  panes: ['selection'],
}
export const clearSearchKey: ListedCommand = {
  id: 'clear-search',
  title: 'Advanced search: clear all',
  shortcut: 'prefix z',
  shortcutPage: '/',
  panes: ['advanced search'],
}
