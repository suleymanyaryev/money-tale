import { transferCategory } from '@/shared/category/built-in-categories'
import type { MonthTransaction } from './day-cards'
import { rowValue } from './row-value'

export interface Folding {
  /** The open receipt, which is unfolded unless the user folded it. */
  openId: string | undefined
  /** What the user chose, by receipt id. */
  unfolded: Record<string, boolean>
  /** In a search, whose receipts show the lines that match. */
  startUnfolded: boolean
}

export interface ReceiptEntry {
  kind: 'receipt'
  id: string
  shopId: string | null
  /** The lines the list shows, by position. */
  lines: MonthTransaction[]
  /** In the currency of the day's total. */
  total: number
  open: boolean
  unfolded: boolean
}

interface TransferEntry {
  kind: 'transfer'
  /** The half entered first of those the list has, which stands for the whole transfer. */
  half: MonthTransaction
  /** Missing in the list of the to wallet too. */
  fee?: MonthTransaction
}

export type DayEntry = ReceiptEntry | TransferEntry | { kind: 'transaction'; row: MonthTransaction }

const isHalf = (row: MonthTransaction) => row.categoryId === transferCategory.id

/** A fee whose transfer has no half in the list gets no entry: it shows as a row of its own. */
function transferEntries(rows: MonthTransaction[]) {
  const transfers = new Map<string, TransferEntry>()
  // Rows come latest first, and the half entered first stands for the transfer.
  for (const row of rows.toReversed()) {
    if (row.transferId && isHalf(row) && !transfers.has(row.transferId)) {
      transfers.set(row.transferId, { kind: 'transfer', half: row })
    }
  }
  for (const row of rows) {
    const transfer = row.transferId ? transfers.get(row.transferId) : undefined
    if (transfer && !isHalf(row)) {
      transfer.fee = row
    }
  }
  return transfers
}

/** Takes the rows of one day with the latest entered first, so a receipt or a transfer is where its latest row is. */
export function dayEntries(
  rows: MonthTransaction[],
  { openId, unfolded, startUnfolded, inMain }: Folding & { inMain: boolean },
): DayEntry[] {
  const entries: DayEntry[] = []
  const receipts = new Map<string, ReceiptEntry>()
  const transfers = transferEntries(rows)
  const listed = new Set<TransferEntry>()
  for (const row of rows) {
    const transfer = row.transferId ? transfers.get(row.transferId) : undefined
    if (transfer) {
      if (!listed.has(transfer)) {
        listed.add(transfer)
        entries.push(transfer)
      }
      continue
    }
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
        unfolded: unfolded[row.receiptId] ?? (startUnfolded || open),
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

/** The id of the row that stands for a transaction: a transfer has one row for all of its own. */
export function listedId(entries: DayEntry[], id: string) {
  for (const entry of entries) {
    if (
      entry.kind === 'transfer' &&
      [entry.half.id, entry.half.otherId, entry.fee?.id].includes(id)
    ) {
      return entry.half.id
    }
  }
  return id
}

/** The element ids of the rows that the keyboard stops on, from top to bottom. */
export const listStops = (entries: DayEntry[]) =>
  entries.flatMap((entry) => {
    if (entry.kind === 'transaction') {
      return transactionStop(entry.row.id)
    }
    if (entry.kind === 'transfer') {
      return transactionStop(entry.half.id)
    }
    const lines = entry.unfolded ? entry.lines : []
    return [receiptStop(entry.id), ...lines.map(({ id }) => transactionStop(id))]
  })
