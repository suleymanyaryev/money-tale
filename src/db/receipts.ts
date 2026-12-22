import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import type { WriteTx } from './migrations'
import {
  assertAllExist,
  insertTransaction,
  personIdsColumn,
  personLinks,
  readWallet,
  tagIdsColumn,
  tagLinks,
  transactionColumns,
  type TransactionDraft,
} from './transactions'

/** What the lines of a receipt share, and what the paper says about them all. */
export interface ReceiptHeader {
  date: string
  walletId: string
  shopId: string | null
  eventId: string | null
  personIds: string[]
  tagIds: string[]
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

/** JSON text, sorted by name as the ids of a transaction are. */
const headerIds = (
  table: 'receipt_people' | 'receipt_tags',
  { column, parent }: typeof personLinks | typeof tagLinks,
  path: string,
) =>
  sql<string>`(SELECT json_group_array(named.id ORDER BY named.name COLLATE NOCASE) FROM ${sql.table(parent)} AS named WHERE named.id IN (SELECT ${sql.ref(column)} FROM ${sql.table(table)} WHERE receipt_id = receipts.id UNION SELECT value FROM json_each(settings.value, ${path})))`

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
    headerValue<string | null>('receipts.event_id', '$.eventId').as('eventId'),
    headerIds('receipt_people', personLinks, '$.personIds').as('personIds'),
    headerIds('receipt_tags', tagLinks, '$.tagIds').as('tagIds'),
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

export const receiptsByIdsQuery = (ids: string[]) =>
  db
    .selectFrom('receipts')
    .select(['id', 'shop_id as shopId', 'wallet_id as walletId', 'printed_total as printedTotal'])
    .where('id', 'in', ids)

export const linesOfReceiptsQuery = (receiptIds: string[]) =>
  db
    .selectFrom('transactions')
    .select(['receipt_id as receiptId', 'wallet_id as walletId', 'amount'])
    .where('receipt_id', 'in', receiptIds)

export const startReceipt = (header: ReceiptHeader) =>
  powerSync.writeTransaction((tx) => writeOpen(tx, header))

/** Returns what was open: the id of a receipt, or a header that had no lines and is now gone. */
export const closeReceipt = () =>
  powerSync.writeTransaction(async (tx) => {
    const was = await readSetting(tx)
    await tx.execute('DELETE FROM settings WHERE id = ?', [openKey])
    return was
  })

/** Closes the one that is open, and returns it as closing does. */
export const continueReceipt = (id: string) =>
  powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'receipts', id, 'The receipt')
    const was = await readSetting(tx)
    await writeOpen(tx, { id })
    return was
  })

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
    if (changes.eventId) {
      await assertExists(tx, 'events', changes.eventId, 'The event')
    }
    await assertAllExist(tx, personLinks, changes.personIds)
    await assertAllExist(tx, tagLinks, changes.tagIds)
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

    const { date, walletId, shopId, eventId, personIds, tagIds, note, printedTotal } = open
    await readWallet(tx, walletId)
    if (eventId) {
      await assertExists(tx, 'events', eventId, 'The event')
    }
    await assertAllExist(tx, personLinks, personIds)
    await assertAllExist(tx, tagLinks, tagIds)
    const id = crypto.randomUUID()
    const row = await insertTransaction(
      tx,
      { ...draft, date, shopId },
      { receiptId: id, position: 1 },
    )
    await tx.execute(
      'INSERT INTO receipts (id, date, wallet_id, shop_id, event_id, note, printed_total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, date, walletId, shopId, eventId, note, printedTotal, row.created_at, row.updated_at],
    )
    for (const personId of personIds) {
      await tx.execute('INSERT INTO receipt_people (id, receipt_id, person_id) VALUES (?, ?, ?)', [
        crypto.randomUUID(),
        id,
        personId,
      ])
    }
    for (const tagId of tagIds) {
      await tx.execute('INSERT INTO receipt_tags (id, receipt_id, tag_id) VALUES (?, ?, ?)', [
        crypto.randomUUID(),
        id,
        tagId,
      ])
    }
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

async function readSetting(tx: WriteTx) {
  const setting = await tx.getOptional<{ value: string }>(
    'SELECT value FROM settings WHERE id = ?',
    [openKey],
  )
  return setting ? (JSON.parse(setting.value) as OpenSetting) : undefined
}

async function readOpen(tx: WriteTx) {
  const open = await readSetting(tx)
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
