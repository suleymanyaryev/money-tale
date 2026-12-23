import { IntegrityError } from '@/shared/errors/integrity-error'
import { transferCategory } from '@/shared/category/built-in-categories'
import { powerSync } from './database'
import { assertExists } from './integrity'
import { assertAllExist, personLinks, tagLinks, type Links } from './links'
import type { WriteTx } from './migrations'
import type { LinkRow } from './named-lists'
import { readProduct } from './products'
import type { Database } from './schema'
import {
  assertAsReceiptSets,
  changedTransaction,
  insertLink,
  putTransactionBack,
  readTransaction,
  readWallet,
  removeTransaction,
  setLinks,
  writeRow,
  type DeletedTransaction,
  type TransactionDraft,
} from './transactions'
import { putTransferBack, removeTransfer, updateTransfer, type DeletedTransfer } from './transfers'

/** What `deleteMany` removed, which `restoreMany` puts back. */
interface DeletedMany {
  transactions: DeletedTransaction[]
  transfers: DeletedTransfer[]
}

/** All or none. A transfer goes whole, whichever of its rows are given. */
export const deleteMany = (ids: string[]) =>
  powerSync.writeTransaction(async (tx) => {
    const deleted: DeletedMany = { transactions: [], transfers: [] }
    const transferIds = new Set<string>()
    for (const id of ids) {
      const { transfer_id: transferId } = await readTransaction(tx, id)
      if (transferId) {
        transferIds.add(transferId)
      } else {
        deleted.transactions.push(await removeTransaction(tx, id))
      }
    }
    for (const transferId of transferIds) {
      deleted.transfers.push(await removeTransfer(tx, transferId))
    }
    return deleted
  })

/** All or none, by the rules of restoring one. Returns the id of the open receipt if a line of it is back. */
export const restoreMany = ({ transactions, transfers }: DeletedMany) =>
  powerSync.writeTransaction(async (tx) => {
    const receipts = new Map(
      transactions.flatMap(({ receipt }) => (receipt ? [[receipt.row.id, receipt] as const] : [])),
    )
    let openId: string | undefined
    // A line pushes on the one that has its position, so the first line of a receipt goes first. It
    // may be another than the last to leave, which has the receipt.
    const inOrder = transactions.toSorted((a, b) => (a.row.position ?? 0) - (b.row.position ?? 0))
    for (const deleted of inOrder) {
      const receiptId = deleted.row.receipt_id
      const receipt = receiptId ? receipts.get(receiptId) : undefined
      if (await putTransactionBack(tx, { ...deleted, receipt })) {
        openId = receiptId!
      }
    }
    for (const deleted of transfers) {
      await putTransferBack(tx, deleted)
    }
    return openId
  })

const columns = {
  categoryId: 'category_id',
  walletId: 'wallet_id',
  itemId: 'item_id',
  date: 'date',
  eventId: 'event_id',
  shopId: 'shop_id',
  periodStart: 'period_start',
  periodEnd: 'period_end',
  note: 'note',
  toFinish: 'to_finish',
} as const
type ManyField = keyof typeof columns

/** The one value that many get, or the one link that they get or lose. A period is both its months. */
export interface ManyChange extends Partial<Pick<TransactionDraft, ManyField>> {
  addTagId?: string
  removeTagId?: string
  addPersonId?: string
  removePersonId?: string
}

export interface Refusal {
  id: string
  reason: string
}

interface StoredTransaction {
  row: Database['transactions']
  personLinks: Database['transaction_people'][]
  tagLinks: Database['transaction_tags'][]
}

/** What `changeMany` wrote, which `undoChangeMany` takes back. */
type ChangedMany = { before: StoredTransaction; after: StoredTransaction }[]

/** Thrown so that the write is not kept. */
class Refused extends Error {
  readonly refusals: Refusal[]
  constructor(refusals: Refusal[]) {
    super('Refused')
    this.refusals = refusals
  }
}

/**
 * All or none: with a refusal nothing is kept. Those that have the value already are left out. A
 * transfer is changed once and whole, whichever of its rows are given.
 */
export async function changeMany(
  ids: string[],
  change: ManyChange,
): Promise<{ refusals: Refusal[]; changed: ChangedMany }> {
  try {
    const changed = await powerSync.writeTransaction((tx) => writeMany(tx, ids, change))
    return { refusals: [], changed }
  } catch (error) {
    if (error instanceof Refused) {
      return { refusals: error.refusals, changed: [] }
    }
    throw error
  }
}

async function writeMany(tx: WriteTx, ids: string[], change: ManyChange) {
  const stored = await readMany(tx, ids)
  const reads = readingOnce(tx)
  const transfers = Map.groupBy(stored.values(), ({ row }) => row.transfer_id ?? undefined)

  const refusals: Refusal[] = []
  const singles: ChangedSingle[] = []
  const changedIds: string[] = []
  for (const [unitId, given] of givenUnits(ids, stored)) {
    try {
      const transfer = transfers.get(unitId)
      if (transfer) {
        const isChanged = await changeGivenTransfer(reads, transfer, change)
        changedIds.push(...(isChanged ? transfer.map(({ row }) => row.id) : []))
      } else {
        const single = await changedSingle(reads, stored.get(unitId), change)
        singles.push(...(single ? [single] : []))
      }
    } catch (error) {
      if (!(error instanceof IntegrityError)) {
        throw error
      }
      refusals.push(...given.map((id) => ({ id, reason: error.message })))
    }
  }
  if (refusals.length > 0) {
    throw new Refused(refusals)
  }

  for (const single of singles) {
    await writeSingle(tx, single)
    changedIds.push(single.row.id)
  }
  const written = await readMany(tx, changedIds)
  return [...written].map(([id, after]) => ({ before: stored.get(id)!, after }))
}

/** The given ids by what they change: a transaction, or a transfer that a half was given of. */
function givenUnits(ids: string[], stored: Map<string, StoredTransaction>) {
  const rowOf = (id: string) => stored.get(id)?.row
  const transferIds = new Set(
    ids
      .map(rowOf)
      .filter((row) => row && isHalf(row))
      .map((row) => row?.transfer_id),
  )
  // A fee found alone stays on its own, and refuses.
  return Map.groupBy(ids, (id) => {
    const transferId = rowOf(id)?.transfer_id
    return transferId && transferIds.has(transferId) ? transferId : id
  })
}

/** Writes it at once, as what refuses later takes the whole write back. False when it has the value already. */
async function changeGivenTransfer(tx: WriteTx, parts: StoredTransaction[], change: ManyChange) {
  const halves = parts.filter(({ row }) => isHalf(row))
  if (halves.every((half) => holds(half, change))) {
    return false
  }
  assertHeldByTransfer(change)
  const half = halves[0]!
  await updateTransfer(tx, half.row.transfer_id!, draftOf(half, change))
  return true
}

interface ChangedSingle {
  row: Database['transactions']
  draft: Partial<TransactionDraft>
}

/** Checked by every rule but not written. Missing when it has the value already. */
async function changedSingle(
  tx: WriteTx,
  old: StoredTransaction | undefined,
  change: ManyChange,
): Promise<ChangedSingle | undefined> {
  if (!old) {
    throw new IntegrityError('The transaction no longer exists.')
  }
  if (holds(old, change)) {
    return
  }
  if (old.row.transfer_id) {
    throw new IntegrityError('A fee follows its transfer.')
  }
  assertAsReceiptSets(old.row, change)
  if (change.walletId) {
    await assertSameCurrency(tx, old.row.wallet_id, change.walletId)
  }
  const draft = draftOf(old, change)
  return { row: await changedTransaction(tx, old.row, draft), draft }
}

async function writeSingle(tx: WriteTx, { row, draft }: ChangedSingle) {
  await writeRow(tx, row)
  if (draft.personIds) {
    await setLinks(tx, personLinks, row.id, draft.personIds)
  }
  if (draft.tagIds) {
    await setLinks(tx, tagLinks, row.id, draft.tagIds)
  }
}

const isHalf = (row: Database['transactions']) => row.category_id === transferCategory.id

const personIdsOf = (stored: StoredTransaction) => stored.personLinks.map(({ person_id: id }) => id)
const tagIdsOf = (stored: StoredTransaction) => stored.tagLinks.map(({ tag_id: id }) => id)

function holds(
  stored: StoredTransaction,
  { addTagId, removeTagId, addPersonId, removePersonId, ...values }: ManyChange,
) {
  const tagIds = tagIdsOf(stored)
  const personIds = personIdsOf(stored)
  return (
    (!addTagId || tagIds.includes(addTagId)) &&
    (!removeTagId || !tagIds.includes(removeTagId)) &&
    (!addPersonId || personIds.includes(addPersonId)) &&
    (!removePersonId || !personIds.includes(removePersonId)) &&
    Object.entries(values).every(([field, value]) => {
      const has = stored.row[columns[field as ManyField]]
      return has === (typeof value === 'boolean' ? Number(value) : value)
    })
  )
}

/** As a change of one, which takes people and tags as the whole new set. */
function draftOf(
  stored: StoredTransaction,
  { addTagId, removeTagId, addPersonId, removePersonId, ...values }: ManyChange,
): Partial<TransactionDraft> {
  const draft: Partial<TransactionDraft> = values
  if (addPersonId || removePersonId) {
    draft.personIds = withOne(personIdsOf(stored), addPersonId, removePersonId)
  }
  if (addTagId || removeTagId) {
    draft.tagIds = withOne(tagIdsOf(stored), addTagId, removeTagId)
  }
  return draft
}

const withOne = (ids: string[], added: string | undefined, removed: string | undefined) =>
  added ? [...ids, added] : ids.filter((id) => id !== removed)

const neverOnTransfer: [keyof ManyChange, string][] = [
  ['categoryId', 'A transfer has no category to change.'],
  ['walletId', 'A transfer is between two wallets. Change them in its details.'],
  ['itemId', 'A transfer has no item.'],
  ['addPersonId', 'A transfer has no people.'],
  ['eventId', 'A transfer has no event.'],
  ['shopId', 'A transfer has no shop.'],
  ['periodStart', 'A transfer has no period.'],
  ['toFinish', 'A transfer has no “to finish” mark.'],
]

function assertHeldByTransfer(change: ManyChange) {
  const found = neverOnTransfer.find(([field]) => change[field] !== undefined)
  if (found) {
    throw new IntegrityError(found[1])
  }
}

/** One can be fixed after such a move, many cannot: 100 TMT would become 100 USD. */
async function assertSameCurrency(tx: WriteTx, oldId: string, id: string) {
  const { currency } = await readWallet(tx, oldId, false)
  const wallet = await readWallet(tx, id)
  if (wallet.currency !== currency) {
    throw new IntegrityError(
      `“${wallet.name}” is in ${wallet.currency}, and the amount is in ${currency}.`,
    )
  }
}

/** All or none: refused when any of the rows or their links is not as the change left it. */
export const undoChangeMany = (changed: ChangedMany) =>
  powerSync.writeTransaction(async (tx) => {
    const now = await readMany(
      tx,
      changed.map(({ after }) => after.row.id),
    )
    const isAsLeft =
      // A transfer may have got a fee.
      now.size === changed.length &&
      changed.every(({ after }) => isSame(now.get(after.row.id), after))
    if (!isAsLeft) {
      throw new IntegrityError('Some of the transactions have changed or gone since.')
    }
    const reads = readingOnce(tx)
    for (const { before, after } of changed) {
      if (!isSame(before.row, after.row)) {
        await writeRow(tx, await rowToPutBack(reads, before.row))
      }
      await putLinksBack(reads, personLinks, before.personLinks, after.personLinks)
      await putLinksBack(reads, tagLinks, before.tagLinks, after.tagLinks)
    }
  })

async function rowToPutBack(tx: WriteTx, row: Database['transactions']) {
  const product = row.product_id ? await readProduct(tx, row.product_id) : undefined
  // The product may be under another item since.
  const back = { ...row, item_id: product?.item_id ?? row.item_id }
  for (const [table, id, noun] of [
    ['wallets', back.wallet_id, 'The wallet'],
    ['categories', back.category_id, 'The category'],
    ['items', back.item_id, 'The item'],
    ['events', back.event_id, 'The event'],
    ['shops', back.shop_id, 'The shop'],
  ] as const) {
    if (id) {
      await assertExists(tx, table, id, noun)
    }
  }
  return back
}

/** With the ids they had, so a sync sees the same links again. */
async function putLinksBack(tx: WriteTx, links: Links, before: LinkRow[], after: LinkRow[]) {
  const had = new Set(before.map(({ id }) => id))
  const has = new Set(after.map(({ id }) => id))
  const added = after.filter(({ id }) => !had.has(id))
  const lost = before.filter(({ id }) => !has.has(id))
  for (const { id } of added) {
    await tx.execute(`DELETE FROM ${links.table} WHERE id = ?`, [id])
  }
  for (const link of lost) {
    await assertAllExist(tx, links, [link[links.column]!])
    await insertLink(tx, links, link)
  }
}

const isSame = <T>(a: T | undefined, b: T) => JSON.stringify(a) === JSON.stringify(b)

/** With every row of the transfers that any of them is of. In a few statements, however many ids there are. */
async function readMany(tx: WriteTx, ids: string[]) {
  const rows = await tx.getAll<Database['transactions']>(
    `WITH given AS (SELECT value AS id FROM json_each(?))
    SELECT * FROM transactions WHERE id IN given OR transfer_id IN (
      SELECT transfer_id FROM transactions WHERE id IN given AND transfer_id IS NOT NULL
    ) ORDER BY id`,
    [JSON.stringify(ids)],
  )
  const readLinks = <Link>(table: string) =>
    tx.getAll<Link>(
      `SELECT * FROM ${table} WHERE transaction_id IN (SELECT value FROM json_each(?)) ORDER BY id`,
      [JSON.stringify(rows.map(({ id }) => id))],
    )
  const people = await readLinks<Database['transaction_people']>('transaction_people')
  const tags = await readLinks<Database['transaction_tags']>('transaction_tags')
  const stored = new Map<string, StoredTransaction>(
    rows.map((row) => [row.id, { row, personLinks: [], tagLinks: [] }]),
  )
  for (const link of people) {
    stored.get(link.transaction_id)!.personLinks.push(link)
  }
  for (const link of tags) {
    stored.get(link.transaction_id)!.tagLinks.push(link)
  }
  return stored
}

/**
 * Many rows ask for the same few wallets, categories and settings, and every statement is a trip
 * to the worker of the database. Only for what the write itself does not change.
 */
function readingOnce(tx: WriteTx): WriteTx {
  const answers = new Map<string, Promise<unknown>>()
  return {
    execute: (sql, params) => tx.execute(sql, params),
    getAll: <T>(sql: string, params?: unknown[]) => tx.getAll<T>(sql, params),
    getOptional: <T>(sql: string, params: unknown[] = []) => {
      const key = JSON.stringify([sql, params])
      const answer = answers.get(key) ?? tx.getOptional<T>(sql, params)
      answers.set(key, answer)
      return answer as Promise<T | null>
    },
  }
}
