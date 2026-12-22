import type { GridField } from './cell-value'

/*
 * On the desktop layout the grid never scrolls sideways. A number column is as wide as its longest
 * number, up to a share of the grid (cqw). The names have no width of their own (max-w-0) and split
 * what is left by their percents. The shares add up to 77cqw with those of `lastLook` and
 * `storedLook`, which leaves room for the padding of the names in the narrowest pane.
 */
const looks: Record<GridField, string> = {
  item: 'lg:w-[26%] lg:max-w-0',
  // The quantity cells and Last stand between two hairlines.
  qty: 'border-l border-edge text-right tabular-nums lg:max-w-[7cqw]',
  unit: 'lg:max-w-[7cqw]',
  size: 'lg:max-w-[9cqw]',
  'per unit': 'text-right tabular-nums lg:max-w-[12cqw]',
  amount: 'text-right tabular-nums lg:max-w-[13cqw]',
  category: 'lg:w-[16%] lg:max-w-0',
  wallet: 'lg:w-[8%] lg:max-w-0',
  people: 'lg:w-[10%] lg:max-w-0',
  tags: 'lg:w-[10%] lg:max-w-0',
  event: 'lg:w-[10%] lg:max-w-0',
  note: 'lg:w-[10%] lg:max-w-0',
  more: 'lg:w-[10%] lg:max-w-0',
}

/** The same for a column's title and its cells. In a folded grid More has the room of Event and Note too. */
export const columnLook = (field: GridField, folded: boolean) =>
  folded && field === 'more' ? 'lg:w-[30%] lg:max-w-0' : looks[field]

export const lastLook = 'border-r border-edge px-1 text-right tabular-nums lg:max-w-[12cqw]'

export const storedLook = 'lg:max-w-[17cqw]'
