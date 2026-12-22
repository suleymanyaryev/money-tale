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
}

/** The fields of the slip in their order, the first of which a new receipt starts in. */
export const slipFields = [
  { field: 'shop name', id: 'slip-shop', label: 'Shop' },
  { field: 'date', id: 'slip-date', label: 'Date' },
  { field: 'wallet', id: 'slip-wallet', label: 'Wallet' },
  { field: 'tags', id: 'slip-tags', label: 'Tags' },
  { field: 'people', id: 'slip-people', label: 'People' },
  { field: 'event', id: 'slip-event', label: 'Event' },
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
  note: '',
  priceBeforeDiscount: null,
  toFinish: false,
})
