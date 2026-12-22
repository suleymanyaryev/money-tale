import type { ListedTransaction } from './day-cards'
import { rowValue } from './row-value'

export interface Folding {
  /** The open receipt, which is unfolded unless the user folded it. */
  openId: string | undefined
  /** What the user chose, by receipt id. */
  unfolded: Record<string, boolean>
}

export interface ReceiptEntry {
  kind: 'receipt'
  id: string
  shopId: string | null
  /** The lines the list shows, by position. */
  lines: ListedTransaction[]
  /** In the currency of the day's total. */
  total: number
  open: boolean
  unfolded: boolean
}

export type DayEntry = ReceiptEntry | { kind: 'transaction'; row: ListedTransaction }

/** Takes the rows of one day in entering order, so a receipt is where its earliest line is. */
export function dayEntries(
  rows: ListedTransaction[],
  { openId, unfolded, inMain }: Folding & { inMain: boolean },
): DayEntry[] {
  const entries: DayEntry[] = []
  const receipts = new Map<string, ReceiptEntry>()
  for (const row of rows) {
    if (!row.receiptId) {
      entries.push({ kind: 'transaction', row })
      continue
    }
    let receipt = receipts.get(row.receiptId)
    if (!receipt) {
      const open = row.receiptId === openId
      receipt = {
        kind: 'receipt',
        id: row.receiptId,
        shopId: row.shopId,
        lines: [],
        total: 0,
        open,
        unfolded: unfolded[row.receiptId] ?? open,
      }
      receipts.set(row.receiptId, receipt)
      entries.push(receipt)
    }
    receipt.lines.push(row)
    receipt.total += rowValue(row, inMain)
  }
  for (const { lines } of receipts.values()) {
    lines.sort((a, b) => a.position! - b.position!)
  }
  return entries
}

export const transactionStop = (id: string) => `transaction-${id}`
export const receiptStop = (id: string) => `receipt-row-${id}`

/** The element ids of the rows that the keyboard stops on, from top to bottom. */
export const listStops = (entries: DayEntry[]) =>
  entries.flatMap((entry) => {
    if (entry.kind === 'transaction') {
      return transactionStop(entry.row.id)
    }
    const lines = entry.unfolded ? entry.lines : []
    return [receiptStop(entry.id), ...lines.map(({ id }) => transactionStop(id))]
  })
