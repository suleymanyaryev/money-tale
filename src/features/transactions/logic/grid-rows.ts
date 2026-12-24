import type { PeriodOrNone } from '@/shared/date/period'
import type { QuantityOrNone } from '@/shared/quantity/quantity'
import type { CellChange, GridRow } from './cell-value'
import type { ListedTransaction } from './day-cards'
import type { OriginalAmount } from './original-amount'
import { transferOf, type Transfer } from './transfer-details'
import { isDebt } from './is-debt'

/**
 * A row made with "Empty row" or "Repeat the last row" and kept on the screen only, until it has an amount.
 * Its unit and size are dropped when it is saved with no quantity.
 */
export interface EmptyRow extends Partial<QuantityOrNone & PeriodOrNone & OriginalAmount> {
  itemId: string | null
  productId?: string | null
  /** Unsigned minor units. */
  amount: number | null
  categoryId: string | null
  /** Missing means the wallet at the top. */
  walletId?: string
  note: string
  /** Missing means the date at the top. */
  date?: string
  toFinish?: boolean
  personIds?: string[]
  tagIds?: string[]
  eventId?: string | null
  shopId?: string | null
  /** It becomes a line of the open receipt, and goes when that closes. */
  onReceipt?: boolean
  /** Unsigned minor units. */
  priceBeforeDiscount?: number | null
  refund?: boolean
  /** The one typed for this row. */
  rate?: number | null
  /** The unit was copied or came from the item or product, and was not typed. */
  unitFilled?: boolean
  /** The id it was saved under, until the live query has the saved row to take its place. */
  savedAs?: string
}

/** What a row that is not saved yet takes, unless it was given its own. Only a receipt gives more than the first two. */
interface TopValues {
  date: string
  walletId: string
  personIds?: string[]
  tagIds?: string[]
  eventId?: string | null
  shopId?: string | null
}

export const savedRow = (row: ListedTransaction): GridRow => ({
  id: row.id,
  saved: true,
  date: row.date,
  createdAt: row.createdAt,
  itemId: row.itemId,
  productId: row.productId,
  amount: row.amount,
  categoryId: row.categoryId,
  walletId: row.walletId,
  personIds: row.personIds,
  eventId: row.eventId,
  shopId: row.shopId,
  tagIds: row.tagIds,
  note: row.note,
  toFinish: row.toFinish === 1,
  priceBeforeDiscount: row.priceBeforeDiscount,
  refund: row.refund === 1,
  rate: row.rate,
  rateTyped: row.rateTyped === 1,
  quantity: row.quantity,
  unitId: row.unitId,
  sizeQuantity: row.sizeQuantity,
  sizeUnitId: row.sizeUnitId,
  periodStart: row.periodStart,
  periodEnd: row.periodEnd,
  originalAmount: row.originalAmount,
  originalCurrency: row.originalCurrency,
})

/** The grid shows no category for it. */
export const transferRow = (transfer: Transfer): GridRow => ({
  ...savedRow(transfer.out),
  categoryId: null,
  transfer,
})

/** `saved` holds all the rows of a transfer, and `ids` only its out half. */
export function gridRows(
  ids: string[],
  saved: ListedTransaction[],
  empty: Record<string, EmptyRow>,
  top: TopValues,
): GridRow[] {
  return ids.flatMap((id): GridRow[] => {
    const row = saved.find((found) => found.id === id)
    if (row) {
      return [
        row.transferId
          ? transferRow(transferOf(saved.filter(({ transferId }) => transferId === row.transferId)))
          : savedRow(row),
      ]
    }
    const unsaved = empty[id]
    return unsaved
      ? [
          {
            ...unsaved,
            id,
            saved: false,
            productId: unsaved.productId ?? null,
            date: unsaved.date ?? top.date,
            walletId: unsaved.walletId ?? top.walletId,
            personIds: unsaved.personIds ?? top.personIds ?? [],
            eventId: unsaved.eventId === undefined ? (top.eventId ?? null) : unsaved.eventId,
            shopId: unsaved.shopId ?? top.shopId ?? null,
            tagIds: unsaved.tagIds ?? top.tagIds ?? [],
            toFinish: unsaved.toFinish ?? false,
            priceBeforeDiscount: unsaved.priceBeforeDiscount ?? null,
            refund: unsaved.refund ?? false,
            rate: unsaved.rate ?? null,
            rateTyped: Boolean(unsaved.rate),
            quantity: unsaved.quantity ?? null,
            unitId: unsaved.unitId ?? null,
            sizeQuantity: unsaved.sizeQuantity ?? null,
            sizeUnitId: unsaved.sizeUnitId ?? null,
            periodStart: unsaved.periodStart ?? null,
            periodEnd: unsaved.periodEnd ?? null,
            originalAmount: unsaved.originalAmount ?? null,
            originalCurrency: unsaved.originalCurrency ?? null,
          },
        ]
      : []
  })
}

/** The grid shows the whole open receipt and nothing else. `receiptId` is null before the first line. */
export function receiptRows(
  receiptId: string | null,
  ids: string[],
  lines: ListedTransaction[],
  empty: Record<string, EmptyRow>,
  top: TopValues,
) {
  const unsaved = ids.filter((id) => empty[id]?.onReceipt)
  const swappedSoon = new Set(unsaved.map((id) => empty[id]!.savedAs))
  const own = lines.filter((line) => line.receiptId === receiptId && !swappedSoon.has(line.id))
  return gridRows([...own.map(({ id }) => id), ...unsaved], own, empty, top)
}

const followIds = (ids: string[], before: string[], after: string[]) => [
  ...ids.filter((id) => !before.includes(id) || after.includes(id)),
  ...after.filter((id) => !before.includes(id) && !ids.includes(id)),
]

/** What a line takes from the header but can have its own of, and the rate typed for its wallet. */
export type LineValues = Pick<EmptyRow, 'walletId' | 'eventId' | 'personIds' | 'tagIds' | 'rate'>

/**
 * The rule for a stored line: what is the row's own stays, and people and tags go one by one. The
 * change has no rate when its wallet is of another currency than the old one.
 */
export function followHeader<T extends LineValues>(
  row: T,
  old: LineValues,
  { walletId, eventId, personIds, tagIds, rate }: CellChange,
): T {
  return {
    ...row,
    ...(walletId && row.walletId === old.walletId && { walletId, ...(rate === null && { rate }) }),
    ...(eventId !== undefined && row.eventId === old.eventId && { eventId }),
    ...(personIds &&
      row.personIds && { personIds: followIds(row.personIds, old.personIds ?? [], personIds) }),
    ...(tagIds && row.tagIds && { tagIds: followIds(row.tagIds, old.tagIds ?? [], tagIds) }),
  }
}

/** A transfer and a debt transaction are typed whole. */
export const isRepeatable = (row: GridRow) => !row.transfer && !isDebt(row)

export const repeated = (row: GridRow, onReceipt: boolean): EmptyRow => ({
  itemId: row.itemId,
  productId: row.productId,
  quantity: null,
  unitId: row.unitId,
  sizeQuantity: row.sizeQuantity,
  sizeUnitId: row.sizeUnitId,
  amount: null,
  categoryId: row.categoryId,
  walletId: row.walletId,
  personIds: row.personIds,
  tagIds: row.tagIds,
  eventId: row.eventId,
  note: '',
  toFinish: row.toFinish,
  onReceipt,
  // The receipt sets these for all its lines.
  ...(!onReceipt && { date: row.date, shopId: row.shopId }),
})
