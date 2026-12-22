import type { GridField } from './cell-value'

/** The same for a column's title and its cells. The quantity cells stand between two hairlines. */
export const columnLooks: Partial<Record<GridField, string>> = {
  qty: 'border-l border-edge text-right tabular-nums',
  'per unit': 'border-r border-edge text-right tabular-nums',
  amount: 'text-right tabular-nums',
}
