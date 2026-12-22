import type { GridRow } from './cell-value'

/** What the lines of the open receipt share. No `id` before the first line. */
export interface OpenReceipt {
  id: string | null
  date: string
  walletId: string
  shopId: string | null
  eventId: string | null
  personIds: string[]
  tagIds: string[]
  note: string
  /** Minor units of the wallet's currency. */
  printedTotal: number | null
}

/**
 * The fields of the slip in their order, the first of which a new receipt starts in. Those with
 * `inCheck` stand in the total check.
 */
export const slipFields = [
  { field: 'shop name', id: 'slip-shop', label: 'Shop' },
  { field: 'date', id: 'slip-date', label: 'Date' },
  { field: 'wallet', id: 'slip-wallet', label: 'Wallet' },
  { field: 'tags', id: 'slip-tags', label: 'Tags' },
  { field: 'people', id: 'slip-people', label: 'People' },
  { field: 'event', id: 'slip-event', label: 'Event' },
  { field: 'note', id: 'slip-note', label: 'Note' },
  { field: 'discount', id: 'slip-discount', label: 'Discount', inCheck: true },
  { field: 'printed total', id: 'slip-printed-total', label: 'Printed total', inCheck: true },
] as const

export const headerRowId = 'receipt-header'

/** The header as a row, so the slip reads, shows and edits its fields as the grid does its cells. */
export const headerRow = ({
  date,
  walletId,
  shopId,
  eventId,
  personIds,
  tagIds,
  note,
  printedTotal,
}: OpenReceipt): GridRow => ({
  id: headerRowId,
  saved: false,
  date,
  walletId,
  shopId,
  eventId,
  personIds,
  tagIds,
  itemId: null,
  amount: null,
  categoryId: null,
  note,
  printedTotal,
  priceBeforeDiscount: null,
  toFinish: false,
})
