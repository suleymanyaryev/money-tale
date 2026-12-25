import type { GridField } from './cell-value'

/*
 * On the desktop layout the grid never scrolls sideways. A number column is as wide as its longest
 * number, up to a share of the grid (cqw). The names have no width of their own (max-w-0) and split
 * what is left by their percents.
 */
const looks: Record<GridField, string> = {
  item: 'lg:w-[20%] lg:max-w-0',
  // The quantity cells stand between two hairlines.
  qty: 'border-l border-edge text-right tabular-nums lg:max-w-[9cqw]',
  unit: 'border-r border-edge lg:max-w-[9cqw]',
  amount: 'text-right tabular-nums lg:max-w-[32cqw]',
  category: 'lg:w-[16%] lg:max-w-0',
  people: 'lg:w-[14%] lg:max-w-0',
  tags: 'lg:w-[12%] lg:max-w-0',
  event: 'lg:w-[12%] lg:max-w-0',
  note: 'lg:w-[12%] lg:max-w-0',
  more: 'lg:w-[14%] lg:max-w-0',
}

/** A folded grid has the least room, and who and what identify a row more than its tags do. */
const foldedLooks: Partial<Record<GridField, string>> = {
  item: 'lg:w-[25%] lg:max-w-0',
  category: 'lg:w-[20%] lg:max-w-0',
  people: 'lg:w-[19%] lg:max-w-0',
  tags: 'lg:w-[10%] lg:max-w-0',
  // It holds the event and the note too.
  more: 'lg:w-[26%] lg:max-w-0',
}

/** The same for a column's title and its cells. */
export const columnLook = (field: GridField, folded: boolean) =>
  (folded && foldedLooks[field]) || looks[field]

export const marksLook = 'px-1 lg:max-w-[14cqw]'
