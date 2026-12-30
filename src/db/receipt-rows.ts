import { IntegrityError } from '@/shared/errors/integrity-error'
import { openKey, readOpenSetting } from './header-uses'
import { assertExists } from './integrity'
import { assertAllExist, personLinks, tagLinks } from './links'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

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
type OpenSetting = OpenHeader | { id: string }

interface OpenHeader extends ReceiptHeader {
  /** The receipt this header was, when its last line left. A new line makes it that receipt again. */
  formerId?: string
}

export async function readSetting(tx: WriteTx) {
  const setting = await readOpenSetting(tx)
  return setting ? (JSON.parse(setting) as OpenSetting) : undefined
}

export async function writeOpen(tx: WriteTx, open: OpenSetting) {
  await tx.execute('DELETE FROM settings WHERE id = ?', [openKey])
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [
    openKey,
    JSON.stringify(open),
  ])
}

export async function readHeader(tx: WriteTx, id: string): Promise<ReceiptHeader> {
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

export async function linkedIds(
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

export interface Difference {
  left: string[]
  came: string[]
  changed: boolean
}

export function difference(before: string[], after: string[]): Difference {
  const left = before.filter((id) => !after.includes(id))
  const came = [...new Set(after)].filter((id) => !before.includes(id))
  return { left, came, changed: left.length + came.length > 0 }
}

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

export async function writeHeader(
  tx: WriteTx,
  id: string,
  header: ReceiptHeader,
  { people, tags }: { people: Difference; tags: Difference },
) {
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
      id,
    ],
  )
  await changeHeaderLinks(tx, 'receipt_people', 'person_id', id, people)
  await changeHeaderLinks(tx, 'receipt_tags', 'tag_id', id, tags)
}

const insertReceipt = (tx: WriteTx, row: Database['receipts']) =>
  tx.execute(
    'INSERT INTO receipts (id, date, wallet_id, shop_id, event_id, note, printed_total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.date,
      row.wallet_id,
      row.shop_id,
      row.event_id,
      row.note,
      row.printed_total,
      row.created_at,
      row.updated_at,
    ],
  )

async function assertNamesExist(tx: WriteTx, header: ReceiptHeader) {
  await assertExists(tx, 'wallets', header.walletId, 'The wallet')
  if (header.shopId) {
    await assertExists(tx, 'shops', header.shopId, 'The shop')
  }
  if (header.eventId) {
    await assertExists(tx, 'events', header.eventId, 'The event')
  }
  await assertAllExist(tx, personLinks, header.personIds)
  await assertAllExist(tx, tagLinks, header.tagIds)
}

/** Stores a receipt that has no row yet, for the lines that the same write gives it. */
export async function openNewReceipt(tx: WriteTx, id: string, header: ReceiptHeader) {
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
}

/** A receipt that went with its last line, for undo. */
export interface RemovedReceipt {
  row: Database['receipts']
  header: ReceiptHeader
  personLinks: Database['receipt_people'][]
  tagLinks: Database['receipt_tags'][]
  wasOpen: boolean
}

/** For after a line has left. An open receipt stays open as a header with no lines. */
export async function removeIfEmpty(tx: WriteTx, id: string): Promise<RemovedReceipt | undefined> {
  if (await tx.getOptional('SELECT id FROM transactions WHERE receipt_id = ? LIMIT 1', [id])) {
    return undefined
  }
  const open = await readSetting(tx)
  const removed = {
    row: (await tx.getOptional<Database['receipts']>('SELECT * FROM receipts WHERE id = ?', [id]))!,
    header: await readHeader(tx, id),
    personLinks: await tx.getAll<Database['receipt_people']>(
      'SELECT * FROM receipt_people WHERE receipt_id = ?',
      [id],
    ),
    tagLinks: await tx.getAll<Database['receipt_tags']>(
      'SELECT * FROM receipt_tags WHERE receipt_id = ?',
      [id],
    ),
    wasOpen: open !== undefined && 'id' in open && open.id === id,
  }
  await tx.execute('DELETE FROM receipt_people WHERE receipt_id = ?', [id])
  await tx.execute('DELETE FROM receipt_tags WHERE receipt_id = ?', [id])
  await tx.execute('DELETE FROM receipts WHERE id = ?', [id])
  if (removed.wasOpen) {
    await writeOpen(tx, { ...removed.header, formerId: id })
  }
  return removed
}

/** The header may have changed on the slip since, and then the receipt takes it as it is now. */
async function bringBack(tx: WriteTx, removed: RemovedReceipt) {
  const { row, header, personLinks, tagLinks } = removed
  const open = await readSetting(tx)
  const onSlip = open && !('id' in open) && open.formerId === row.id ? open : undefined
  const now = onSlip ?? header
  await assertNamesExist(tx, now)
  await insertReceipt(tx, row)
  for (const link of personLinks) {
    await tx.execute('INSERT INTO receipt_people (id, receipt_id, person_id) VALUES (?, ?, ?)', [
      link.id,
      link.receipt_id,
      link.person_id,
    ])
  }
  for (const link of tagLinks) {
    await tx.execute('INSERT INTO receipt_tags (id, receipt_id, tag_id) VALUES (?, ?, ?)', [
      link.id,
      link.receipt_id,
      link.tag_id,
    ])
  }
  if (onSlip) {
    await writeHeader(tx, row.id, now, {
      people: difference(header.personIds, now.personIds),
      tags: difference(header.tagIds, now.tagIds),
    })
  }
  // Another receipt opened since stays open.
  if (onSlip || (!open && removed.wasOpen)) {
    await writeOpen(tx, { id: row.id })
  }
}

export interface Place {
  receiptId: string
  position: number
}

/**
 * Makes the place of a line that left free again. `line` is what the receipt must still agree with.
 * Returns whether the receipt is open now.
 */
export async function reopenPlace(
  tx: WriteTx,
  { receiptId, position }: Place,
  line: { date: string; shop_id: string | null },
  removed: RemovedReceipt | undefined,
) {
  const readReceipt = () =>
    tx.getOptional<Database['receipts']>('SELECT * FROM receipts WHERE id = ?', [receiptId])
  // A line entered since has made it again already.
  if (removed && !(await readReceipt())) {
    await bringBack(tx, removed)
  }
  await assertExists(tx, 'receipts', receiptId, 'The receipt')
  const receipt = (await readReceipt())!
  if (receipt.date !== line.date) {
    throw new IntegrityError('The line and the receipt no longer have the same date.')
  }
  if (receipt.shop_id !== line.shop_id) {
    throw new IntegrityError('The line and the receipt no longer have the same shop.')
  }
  // A line entered after the last one left has its position.
  if (
    await tx.getOptional('SELECT id FROM transactions WHERE receipt_id = ? AND position = ?', [
      receiptId,
      position,
    ])
  ) {
    await tx.execute(
      'UPDATE transactions SET position = position + 1, updated_at = ? WHERE receipt_id = ? AND position >= ?',
      [new Date().toISOString(), receiptId, position],
    )
  }
  const open = await readSetting(tx)
  return open !== undefined && 'id' in open && open.id === receiptId
}
