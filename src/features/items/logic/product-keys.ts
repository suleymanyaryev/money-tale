import type { ListedCommand } from '@/shared/commands/commands'

const shortcutPage = '/items'
// The rows of the products are in the form of their item.
const panes = ['form']

/** Registered by the row of the product that has the keyboard. */
export const productMergeKey: ListedCommand = {
  id: 'merge-product',
  title: 'Merge product',
  shortcut: 'prefix m',
  group: 'Items',
  shortcutPage,
  panes,
}
export const productDeleteKey: ListedCommand = {
  id: 'delete-product',
  title: 'Delete product',
  shortcut: 'prefix x',
  group: 'Items',
  shortcutPage,
  panes,
}
export const productMoveKey: ListedCommand = {
  id: 'move-product',
  title: 'Move product',
  shortcut: 'prefix v',
  group: 'Items',
  shortcutPage,
  panes,
}
