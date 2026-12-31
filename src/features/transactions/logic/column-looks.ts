import type { GridField } from './cell-value'
import type { Folded } from './folded'

type Looks = Partial<Record<GridField, string>>

/*
 * On the desktop layout the grid never scrolls sideways. A number column is as wide as its longest
 * number, up to a share of the grid (cqw). The names have no width of their own (max-w-0) and split
 * what is left by their percents.
 */
const looks: Record<GridField, string> = {
  item: 'lg:w-[17%] lg:max-w-0',
  // The quantity cells stand between two hairlines.
  qty: 'border-l border-edge text-right tabular-nums lg:max-w-[9cqw]',
  unit: 'lg:max-w-[9cqw]',
  size: 'border-r border-edge lg:max-w-[9cqw]',
  amount: 'text-right tabular-nums lg:max-w-[32cqw]',
  category: 'lg:w-[16%] lg:max-w-0',
  people: 'lg:w-[14%] lg:max-w-0',
  tags: 'lg:w-[12%] lg:max-w-0',
  event: 'lg:w-[13%] lg:max-w-0',
  note: 'lg:w-[13%] lg:max-w-0',
  more: 'lg:w-[15%] lg:max-w-0',
}

/** In every step who and what get the most, as they identify a row more than its tags do. */
const notesFolded: Looks = {
  item: 'lg:w-[30%] lg:max-w-0',
  category: 'lg:w-[17%] lg:max-w-0',
  people: 'lg:w-[18%] lg:max-w-0',
  tags: 'lg:w-[11%] lg:max-w-0',
  // It holds the event and the note too.
  more: 'lg:w-[24%] lg:max-w-0',
}

/** In the narrowest grid a category is its icon alone. */
const iconOnly = 'lg:@max-[520px]:w-8 lg:@max-[520px]:max-w-8'

const tagsFolded: Looks = {
  item: 'lg:w-[43%] lg:max-w-0 lg:@max-[520px]:w-[64%]',
  category: `lg:w-[21%] lg:max-w-0 ${iconOnly}`,
  people: 'lg:w-[27%] lg:max-w-0 lg:@max-[520px]:w-[20%]',
  more: 'lg:w-[9%] lg:max-w-0 lg:@max-[520px]:w-[16%]',
}

const peopleFolded: Looks = {
  item: 'lg:w-[50%] lg:max-w-0',
  category: `lg:w-[18%] lg:max-w-0 ${iconOnly}`,
  more: 'lg:w-[50%] lg:max-w-0',
}

function foldedLooks(folded: Folded) {
  if (folded.includes('people')) {
    return peopleFolded
  }
  if (folded.includes('tags')) {
    return tagsFolded
  }
  return folded.length > 0 ? notesFolded : {}
}

/** The same for a column's title and its cells. */
export const columnLook = (field: GridField, folded: Folded) =>
  foldedLooks(folded)[field] ?? looks[field]

export const marksLook = 'px-1 lg:max-w-[16cqw]'
