import { IntegrityError } from '@/shared/errors/integrity-error'
import { transferCategory } from '@/shared/category/built-in-categories'
import { powerSync } from './database'
import { assertExists } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'
import {
  changedTransaction,
  putTransactionBack,
  readTransaction,
  removeTransaction,
  writeRow,
  type DeletedTransaction,
} from './transactions'
import { putTransferBack, removeTransfer, type DeletedTransfer } from './transfers'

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

/** The one value that many get. */
export interface ManyChange {
  categoryId: string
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

/** All or none: with a refusal nothing is written. Those that have the value already are left out. */
export const changeMany = (ids: string[], change: ManyChange) =>
  powerSync.writeTransaction(async (tx) => {
    const stored = await readMany(tx, ids)
    const reads = readingOnce(tx)
    const halves = [...stored.values()].filter(({ row }) => row.category_id === transferCategory.id)
    const transferIds = new Set(halves.map(({ row }) => row.transfer_id))
    const refusals: Refusal[] = []
    const rows: Database['transactions'][] = []
    for (const id of ids) {
      try {
        const old = stored.get(id)?.row ?? (await readTransaction(tx, id))
        if (transferIds.has(old.transfer_id)) {
          throw new IntegrityError('A transfer has no category to change.')
        }
        if (old.category_id === change.categoryId) {
          continue
        }
        if (old.transfer_id) {
          throw new IntegrityError('A fee follows its transfer.')
        }
        rows.push(await changedTransaction(reads, old, change))
      } catch (error) {
        if (!(error instanceof IntegrityError)) {
          throw error
        }
        refusals.push({ id, reason: error.message })
      }
    }
    const changed: ChangedMany = []
    if (refusals.length > 0) {
      return { refusals, changed }
    }
    for (const row of rows) {
      await writeRow(tx, row)
    }
    const written = await readMany(
      tx,
      rows.map(({ id }) => id),
    )
    for (const [id, after] of written) {
      changed.push({ before: stored.get(id)!, after })
    }
    return { refusals, changed }
  })

/** All or none: refused when any of the rows or their links is not as the change left it. */
export const undoChangeMany = (changed: ChangedMany) =>
  powerSync.writeTransaction(async (tx) => {
    const now = await readMany(
      tx,
      changed.map(({ after }) => after.row.id),
    )
    if (changed.some(({ after }) => !isSame(now.get(after.row.id), after))) {
      throw new IntegrityError('Some of the transactions have changed or gone since.')
    }
    const reads = readingOnce(tx)
    for (const { before } of changed) {
      if (before.row.category_id) {
        await assertExists(reads, 'categories', before.row.category_id, 'The category')
      }
      await writeRow(tx, before.row)
    }
  })

const isSame = (a: StoredTransaction | undefined, b: StoredTransaction) =>
  JSON.stringify(a) === JSON.stringify(b)

/** In a few statements, however many ids there are. */
async function readMany(tx: WriteTx, ids: string[]) {
  const given = [JSON.stringify(ids)]
  const read = <Row>(table: string, column: string) =>
    tx.getAll<Row>(
      `SELECT * FROM ${table} WHERE ${column} IN (SELECT value FROM json_each(?)) ORDER BY id`,
      given,
    )
  const rows = await read<Database['transactions']>('transactions', 'id')
  const people = await read<Database['transaction_people']>('transaction_people', 'transaction_id')
  const tags = await read<Database['transaction_tags']>('transaction_tags', 'transaction_id')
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
