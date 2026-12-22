import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import type { WriteTx } from './migrations'
import {
  insertTransaction,
  personIdsColumn,
  readWallet,
  tagIdsColumn,
  transactionColumns,
  type TransactionDraft,
} from './transactions'

/** What the lines of a receipt share, and what the paper says about them all. */
export interface ReceiptHeader {
  date: string
  walletId: string
  shopId: string | null
  /** The note of the receipt itself. */
  note: string
  /** Minor units of the wallet's currency. */
  printedTotal: number | null
}

/**
 * The setting of the open receipt. A receipt has a row only while it has lines, so until the first
 * one the setting holds the header itself, and after it the id of the receipt.
 */
const openKey = 'open-receipt'
type OpenSetting = ReceiptHeader | { id: string }

const headerValue = <T>(column: string, path: string) =>
  sql<T>`coalesce(${sql.ref(column)}, json_extract(settings.value, ${path}))`

/**
 * At most one row, with no `id` before the first line. The setting and the receipt are read
 * together: read one after the other, a new receipt would be missing for a moment and its slip
 * would go. A setting that names a missing receipt has no date, so none is open.
 */
export const openReceiptQuery = db
  .selectFrom('settings')
  .leftJoin('receipts', (join) =>
    join.on(sql<boolean>`receipts.id = json_extract(settings.value, '$.id')`),
  )
  .select([
    'receipts.id',
    headerValue<string>('receipts.date', '$.date').as('date'),
    headerValue<string>('receipts.wallet_id', '$.walletId').as('walletId'),
    headerValue<string | null>('receipts.shop_id', '$.shopId').as('shopId'),
    headerValue<string>('receipts.note', '$.note').as('note'),
    headerValue<number | null>('receipts.printed_total', '$.printedTotal').as('printedTotal'),
  ])
  .where('settings.id', '=', openKey)
  .where(headerValue('receipts.date', '$.date'), 'is not', null)

export const receiptLinesQuery = (receiptId: string) =>
  db
    .selectFrom('transactions')
    .select(transactionColumns)
    .select(personIdsColumn)
    .select(tagIdsColumn)
    .where('receipt_id', '=', receiptId)
    .orderBy('position')

export const startReceipt = (header: ReceiptHeader) =>
  powerSync.writeTransaction((tx) => writeOpen(tx, header))

export const closeReceipt = () =>
  powerSync.writeTransaction((tx) => tx.execute('DELETE FROM settings WHERE id = ?', [openKey]))

export async function changeReceiptHeader(changes: Partial<ReceiptHeader>) {
  await powerSync.writeTransaction(async (tx) => {
    const open = await readOpen(tx)
    const { note, printedTotal, ...shared } = changes
    if ('id' in open && Object.keys(shared).length === 0) {
      await changePaper(tx, open.id, { note, printedTotal })
      return
    }
    if ('id' in open) {
      throw new IntegrityError('The header can be changed only before the first line.')
    }
    if (changes.walletId) {
      await readWallet(tx, changes.walletId)
    }
    if (changes.shopId) {
      await assertExists(tx, 'shops', changes.shopId, 'The shop')
    }
    await writeOpen(tx, { ...open, ...changes })
  })
}

/**
 * Adds to the receipt that is open when the write runs, not to the one on the screen, so that two
 * quick first lines never make two receipts.
 */
export function addReceiptLine(draft: TransactionDraft) {
  return powerSync.writeTransaction(async (tx) => {
    const open = await readOpen(tx)
    if ('id' in open) {
      const { date, shop_id: shopId } = (await tx.getOptional<{
        date: string
        shop_id: string | null
      }>('SELECT date, shop_id FROM receipts WHERE id = ?', [open.id]))!
      const last = await tx.getOptional<{ position: number }>(
        'SELECT max(position) AS position FROM transactions WHERE receipt_id = ?',
        [open.id],
      )
      return insertTransaction(
        tx,
        { ...draft, date, shopId },
        { receiptId: open.id, position: last!.position + 1 },
      )
    }

    const { date, walletId, shopId, note, printedTotal } = open
    await readWallet(tx, walletId)
    const id = crypto.randomUUID()
    const row = await insertTransaction(
      tx,
      { ...draft, date, shopId },
      { receiptId: id, position: 1 },
    )
    await tx.execute(
      'INSERT INTO receipts (id, date, wallet_id, shop_id, note, printed_total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, date, walletId, shopId, note, printedTotal, row.created_at, row.updated_at],
    )
    await writeOpen(tx, { id })
    return row
  })
}

export interface DiscountableLine {
  id: string
  /** Signed minor units, as the price is. */
  amount: number
  priceBeforeDiscount: number | null
  currency: string
  headerCurrency: string
}

type LinePrice = Pick<DiscountableLine, 'id' | 'amount' | 'priceBeforeDiscount'>

/**
 * `spread` gives the new prices, or throws to refuse. It gets the lines as this write finds them, so
 * a line another tab has just added is discounted too. Returns what `undoDiscount` needs.
 */
export function discountReceipt(spread: (lines: DiscountableLine[]) => LinePrice[]) {
  return powerSync.writeTransaction(async (tx) => {
    const open = await readOpen(tx)
    const lines =
      'id' in open
        ? await tx.getAll<DiscountableLine>(
            `SELECT line.id, line.amount, line.price_before_discount AS priceBeforeDiscount,
              own.currency, header.currency AS headerCurrency
            FROM transactions AS line
            JOIN wallets AS own ON own.id = line.wallet_id
            JOIN receipts ON receipts.id = line.receipt_id
            JOIN wallets AS header ON header.id = receipts.wallet_id
            WHERE line.receipt_id = ? ORDER BY line.position`,
            [open.id],
          )
        : []
    const after = spread(lines)
    await writePrices(tx, after)
    const changed = new Set(after.map(({ id }) => id))
    return { before: lines.filter(({ id }) => changed.has(id)), after }
  })
}

export async function undoDiscount({ before, after }: { before: LinePrice[]; after: LinePrice[] }) {
  await powerSync.writeTransaction(async (tx) => {
    for (const { id, amount, priceBeforeDiscount } of after) {
      await assertExists(tx, 'transactions', id, 'A line')
      const now = (await tx.getOptional<{ amount: number; price: number | null }>(
        'SELECT amount, price_before_discount AS price FROM transactions WHERE id = ?',
        [id],
      ))!
      if (now.amount !== amount || now.price !== priceBeforeDiscount) {
        throw new IntegrityError('The amount of a line has changed since the discount.')
      }
    }
    await writePrices(tx, before)
  })
}

async function writePrices(tx: WriteTx, lines: LinePrice[]) {
  const now = new Date().toISOString()
  for (const { id, amount, priceBeforeDiscount } of lines) {
    await tx.execute(
      'UPDATE transactions SET amount = ?, price_before_discount = ?, updated_at = ? WHERE id = ?',
      [amount, priceBeforeDiscount, now, id],
    )
  }
}

/** The note and the printed total belong to the receipt only, so no line changes with them. */
async function changePaper(
  tx: WriteTx,
  id: string,
  changes: Partial<Pick<ReceiptHeader, 'note' | 'printedTotal'>>,
) {
  const old = (await tx.getOptional<{ note: string; printed_total: number | null }>(
    'SELECT note, printed_total FROM receipts WHERE id = ?',
    [id],
  ))!
  await tx.execute('UPDATE receipts SET note = ?, printed_total = ?, updated_at = ? WHERE id = ?', [
    changes.note ?? old.note,
    changes.printedTotal === undefined ? old.printed_total : changes.printedTotal,
    new Date().toISOString(),
    id,
  ])
}

async function readOpen(tx: WriteTx) {
  const setting = await tx.getOptional<{ value: string }>(
    'SELECT value FROM settings WHERE id = ?',
    [openKey],
  )
  const open = setting && (JSON.parse(setting.value) as OpenSetting)
  const gone =
    open &&
    'id' in open &&
    !(await tx.getOptional('SELECT id FROM receipts WHERE id = ?', [open.id]))
  if (!open || gone) {
    throw new IntegrityError('No receipt is open. It may have been closed in another tab.')
  }
  return open
}

async function writeOpen(tx: WriteTx, open: OpenSetting) {
  await tx.execute('DELETE FROM settings WHERE id = ?', [openKey])
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [
    openKey,
    JSON.stringify(open),
  ])
}
