import { sql } from 'kysely'
import { correctionCategory, debtCategory } from '@/shared/category/built-in-categories'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { openKey } from './header-uses'
import { assertExists } from './integrity'
import { assertAllExist, personLinks, tagLinks } from './links'
import type { WriteTx } from './migrations'
import { makeNewNames, type WithNewNames } from './new-names'
import {
  assertNamesExist,
  changeHeaderLinks,
  difference,
  insertReceipt,
  linkedIds,
  readHeader,
  readSetting,
  removeIfEmpty,
  reopenPlace,
  writeHeader,
  writeOpen,
  type Difference,
  type Place,
  type ReceiptHeader,
  type RemovedReceipt,
} from './receipt-rows'
import type { Database } from './schema'
import { personIdsColumn, refundSql, tagIdsColumn, transactionColumns } from './transaction-queries'
import { readTransaction, readWallet, writeRow } from './transaction-rows'
import {
  debtOnReceipt,
  insertTransaction,
  updateTransaction,
  type TransactionDraft,
} from './transactions'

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

export const continueReceipt = (id: string) =>
  powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'receipts', id, 'The receipt')
    const was = await readSetting(tx)
    await writeOpen(tx, { id })
    return was
  })

export const changeReceiptHeader = (given: Partial<ReceiptHeader> & WithNewNames) =>
  powerSync.writeTransaction(async (tx) => {
    const changes = await makeNewNames(tx, given)
    await changeOpen(tx, () => changes)
  })

/** Steps from the stored date, so a key pressed again before the screen has caught up still counts. */
export const stepReceiptDate = (step: (date: string) => string) =>
  powerSync.writeTransaction((tx) => changeOpen(tx, ({ date }) => ({ date: step(date) })))

async function changeOpen(tx: WriteTx, changesOf: (old: ReceiptHeader) => Partial<ReceiptHeader>) {
  const open = await readOpen(tx)
  const old = 'id' in open ? await readHeader(tx, open.id) : open
  const header = { ...old, ...changesOf(old) }
  const people = difference(old.personIds, header.personIds)
  const tags = difference(old.tagIds, header.tagIds)
  await assertUsable(tx, old, header)
  await assertAllExist(tx, personLinks, people.came)
  await assertAllExist(tx, tagLinks, tags.came)
  if (!('id' in open)) {
    await writeOpen(tx, header)
    return
  }

  await writeHeader(tx, open.id, header, { people, tags })

  const lines = await tx.getAll<Database['transactions']>(
    'SELECT * FROM transactions WHERE receipt_id = ? ORDER BY position',
    [open.id],
  )
  for (const line of lines) {
    await changeLine(tx, line, { old, header, people, tags })
  }
}

/** What the header has already is not checked, so something archived since does not lock the other fields. */
async function assertUsable(tx: WriteTx, old: ReceiptHeader, header: ReceiptHeader) {
  if (header.walletId !== old.walletId) {
    await readWallet(tx, header.walletId)
  }
  if (header.shopId && header.shopId !== old.shopId) {
    await assertExists(tx, 'shops', header.shopId, 'The shop')
  }
  if (header.eventId && header.eventId !== old.eventId) {
    await assertExists(tx, 'events', header.eventId, 'The event')
  }
}

async function changeLine(
  tx: WriteTx,
  line: Database['transactions'],
  {
    old,
    header,
    people,
    tags,
  }: { old: ReceiptHeader; header: ReceiptHeader; people: Difference; tags: Difference },
) {
  const change: Partial<TransactionDraft> = {
    ...(header.date !== old.date && { date: header.date }),
    ...(header.shopId !== old.shopId && { shopId: header.shopId }),
    ...(header.walletId !== old.walletId &&
      line.wallet_id === old.walletId && { walletId: header.walletId }),
    ...(header.eventId !== old.eventId &&
      line.event_id === old.eventId && { eventId: header.eventId }),
    ...(people.changed && {
      personIds: withDifference(
        await linkedIds(tx, 'transaction_people', 'person_id', 'transaction_id', line.id),
        people,
      ),
    }),
    ...(tags.changed && {
      tagIds: withDifference(
        await linkedIds(tx, 'transaction_tags', 'tag_id', 'transaction_id', line.id),
        tags,
      ),
    }),
  }
  if (Object.keys(change).length > 0) {
    await updateTransaction(tx, line.id, change)
  }
}

export const addReceiptLine = (draft: TransactionDraft & WithNewNames) =>
  powerSync.writeTransaction(async (tx) => {
    const { place, date, shopId } = await placeAtEnd(tx)
    return insertTransaction(tx, { ...draft, date, shopId }, place)
  })

/**
 * In the receipt that is open when the write runs, not in the one on the screen, so that two quick
 * first lines never make two receipts. The first line stores the receipt.
 */
async function placeAtEnd(tx: WriteTx) {
  const open = await readOpen(tx)
  if ('id' in open) {
    const { date, shopId } = await readHeader(tx, open.id)
    const last = await tx.getOptional<{ position: number }>(
      'SELECT max(position) AS position FROM transactions WHERE receipt_id = ?',
      [open.id],
    )
    return { place: { receiptId: open.id, position: last!.position + 1 }, date, shopId }
  }

  const { formerId: id = crypto.randomUUID(), ...header } = open
  await assertNamesExist(tx, header)
  const now = new Date().toISOString()
  await insertReceipt(tx, {
    id,
    date: header.date,
    wallet_id: header.walletId,
    shop_id: header.shopId,
    event_id: header.eventId,
    note: header.note,
    printed_total: header.printedTotal,
    created_at: now,
    updated_at: now,
  })
  await changeHeaderLinks(tx, 'receipt_people', 'person_id', id, difference([], header.personIds))
  await changeHeaderLinks(tx, 'receipt_tags', 'tag_id', id, difference([], header.tagIds))
  await writeOpen(tx, { id })
  return { place: { receiptId: id, position: 1 }, date: header.date, shopId: header.shopId }
}

const writePlace = (tx: WriteTx, id: string, place?: Place) =>
  tx.execute('UPDATE transactions SET receipt_id = ?, position = ?, updated_at = ? WHERE id = ?', [
    place?.receiptId ?? null,
    place?.position ?? null,
    new Date().toISOString(),
    id,
  ])

/** What `takeOutOfReceipt` did, which `undoTakeOut` takes back. */
interface TakenOut {
  id: string
  place: Place
  /** Set when the line was the last one. */
  receipt: RemovedReceipt | undefined
}

export const takeOutOfReceipt = (id: string): Promise<TakenOut> =>
  powerSync.writeTransaction(async (tx) => {
    const { receipt_id: receiptId, position } = await readTransaction(tx, id)
    if (!receiptId) {
      throw new IntegrityError('This transaction is in no receipt.')
    }
    await writePlace(tx, id)
    return {
      id,
      place: { receiptId, position: position! },
      receipt: await removeIfEmpty(tx, receiptId),
    }
  })

export const undoTakeOut = ({ id, place, receipt }: TakenOut) =>
  powerSync.writeTransaction(async (tx) => {
    const line = await readTransaction(tx, id)
    assertInNoReceipt(line)
    const isOpen = await reopenPlace(tx, place, line, receipt)
    await writePlace(tx, id, place)
    return isOpen
  })

function assertInNoReceipt(line: Database['transactions']) {
  if (line.receipt_id) {
    throw new IntegrityError('This transaction is already in a receipt.')
  }
}

/** The transaction as it was, and as `addToReceipt` made it. */
interface AddedIn {
  before: Database['transactions']
  after: Database['transactions']
}

export const addToReceipt = (id: string): Promise<AddedIn> =>
  powerSync.writeTransaction(async (tx) => {
    const before = await readTransaction(tx, id)
    if (before.transfer_id) {
      throw new IntegrityError('A receipt holds only what was bought, not a transfer or its fee.')
    }
    if (before.category_id === debtCategory.id) {
      throw new IntegrityError(debtOnReceipt)
    }
    if (before.category_id === correctionCategory.id) {
      throw new IntegrityError('A receipt holds only what was bought, not a correction.')
    }
    assertInNoReceipt(before)
    const { place, date, shopId } = await placeAtEnd(tx)
    await updateTransaction(tx, id, { date, shopId })
    await writePlace(tx, id, place)
    return { before, after: await readTransaction(tx, id) }
  })

export async function undoAddToReceipt({ before, after }: AddedIn) {
  await powerSync.writeTransaction(async (tx) => {
    const now = await readTransaction(tx, before.id)
    if (JSON.stringify(now) !== JSON.stringify(after)) {
      throw new IntegrityError('The line has changed since.')
    }
    if (before.shop_id) {
      await assertExists(tx, 'shops', before.shop_id, 'The shop')
    }
    await writeRow(tx, {
      ...now,
      date: before.date,
      rate: before.rate,
      rate_typed: before.rate_typed,
      shop_id: before.shop_id,
      receipt_id: null,
      position: null,
      updated_at: new Date().toISOString(),
    })
    await removeIfEmpty(tx, after.receipt_id!)
  })
}

export interface DiscountableLine {
  id: string
  /** Signed minor units, as the price is. */
  amount: number
  priceBeforeDiscount: number | null
  /** 1 for money back in an expense category. */
  refund: number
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
              ${refundSql('line')} AS refund,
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

const withDifference = (ids: string[], { left, came }: Difference) => [
  ...ids.filter((id) => !left.includes(id)),
  ...came,
]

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
