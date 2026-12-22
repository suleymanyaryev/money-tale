import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { openKey } from './header-uses'
import { assertExists } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'
import {
  assertAllExist,
  insertTransaction,
  personIdsColumn,
  personLinks,
  readWallet,
  tagIdsColumn,
  tagLinks,
  transactionColumns,
  updateTransaction,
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
 * What the setting `openKey` holds. A receipt has a row only while it has lines, so until the first
 * one the setting holds the header itself, and after it the id of the receipt.
 */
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

export const readOpenReceipt = () => openReceiptQuery.executeTakeFirst()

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

export const changeReceiptHeader = (changes: Partial<ReceiptHeader>) =>
  powerSync.writeTransaction((tx) => changeOpen(tx, () => changes))

/** Steps from the stored date, so a key pressed again before the screen has caught up still counts. */
export const stepReceiptDate = (step: (date: string) => string) =>
  powerSync.writeTransaction((tx) => changeOpen(tx, ({ date }) => ({ date: step(date) })))

/** The lines take what changed, unless they have their own wallet or event. One refused line refuses it all. */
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

  await tx.execute(
    'UPDATE receipts SET date = ?, wallet_id = ?, shop_id = ?, event_id = ?, note = ?, printed_total = ?, updated_at = ? WHERE id = ?',
    [
      header.date,
      header.walletId,
      header.shopId,
      header.eventId,
      header.note,
      header.printedTotal,
      new Date().toISOString(),
      open.id,
    ],
  )
  await changeHeaderLinks(tx, 'receipt_people', 'person_id', open.id, people)
  await changeHeaderLinks(tx, 'receipt_tags', 'tag_id', open.id, tags)

  const lines = await tx.getAll<Database['transactions']>(
    'SELECT * FROM transactions WHERE receipt_id = ? ORDER BY position',
    [open.id],
  )
  for (const line of lines) {
    await changeLine(tx, line, { old, header, people, tags })
  }
}

/** What the header has already is not checked, so something archived or deleted since does not lock the other fields. */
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
    await changeHeaderLinks(tx, 'receipt_people', 'person_id', id, difference([], personIds))
    await changeHeaderLinks(tx, 'receipt_tags', 'tag_id', id, difference([], tagIds))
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

async function readHeader(tx: WriteTx, id: string): Promise<ReceiptHeader> {
  const receipt = (await tx.getOptional<Database['receipts']>(
    'SELECT * FROM receipts WHERE id = ?',
    [id],
  ))!
  return {
    date: receipt.date,
    walletId: receipt.wallet_id,
    shopId: receipt.shop_id,
    eventId: receipt.event_id,
    personIds: await linkedIds(tx, 'receipt_people', 'person_id', 'receipt_id', id),
    tagIds: await linkedIds(tx, 'receipt_tags', 'tag_id', 'receipt_id', id),
    note: receipt.note ?? '',
    printedTotal: receipt.printed_total,
  }
}

async function linkedIds(
  tx: WriteTx,
  table: 'receipt_people' | 'receipt_tags' | 'transaction_people' | 'transaction_tags',
  column: 'person_id' | 'tag_id',
  owner: 'receipt_id' | 'transaction_id',
  id: string,
) {
  const links = await tx.getAll<{ other: string }>(
    `SELECT ${column} AS other FROM ${table} WHERE ${owner} = ?`,
    [id],
  )
  return links.map(({ other }) => other)
}

interface Difference {
  left: string[]
  came: string[]
  changed: boolean
}

function difference(before: string[], after: string[]): Difference {
  const left = before.filter((id) => !after.includes(id))
  const came = [...new Set(after)].filter((id) => !before.includes(id))
  return { left, came, changed: left.length + came.length > 0 }
}

const withDifference = (ids: string[], { left, came }: Difference) => [
  ...ids.filter((id) => !left.includes(id)),
  ...came,
]

/** A link that stays keeps its row, so a sync sees nothing change for it. */
async function changeHeaderLinks(
  tx: WriteTx,
  table: 'receipt_people' | 'receipt_tags',
  column: 'person_id' | 'tag_id',
  receiptId: string,
  { left, came }: Difference,
) {
  for (const id of left) {
    await tx.execute(`DELETE FROM ${table} WHERE receipt_id = ? AND ${column} = ?`, [receiptId, id])
  }
  for (const id of came) {
    await tx.execute(`INSERT INTO ${table} (id, receipt_id, ${column}) VALUES (?, ?, ?)`, [
      crypto.randomUUID(),
      receiptId,
      id,
    ])
  }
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
