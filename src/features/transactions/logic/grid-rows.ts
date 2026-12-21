import type { GridRow } from './cell-value'
import type { ListedTransaction } from './day-cards'

/** A row made with "Empty row" and kept on the screen only, until it has an amount. */
export interface EmptyRow {
  itemId: string | null
  /** Unsigned minor units. */
  amount: number | null
  categoryId: string | null
  /** Missing means the wallet at the top. */
  walletId?: string
  note: string
}

export function gridRows(
  ids: string[],
  saved: ListedTransaction[],
  empty: Record<string, EmptyRow>,
  top: { date: string; walletId: string },
): GridRow[] {
  return ids.flatMap((id): GridRow[] => {
    const row = saved.find((found) => found.id === id)
    if (row) {
      return [
        {
          id,
          saved: true,
          date: row.date,
          itemId: row.itemId,
          amount: row.amount,
          categoryId: row.categoryId,
          walletId: row.walletId,
          note: row.note,
          toFinish: row.toFinish === 1,
        },
      ]
    }
    const unsaved = empty[id]
    return unsaved
      ? [
          {
            ...unsaved,
            id,
            saved: false,
            date: top.date,
            walletId: unsaved.walletId ?? top.walletId,
            toFinish: false,
          },
        ]
      : []
  })
}
