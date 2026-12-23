import { powerSync } from './database'
import {
  putTransactionBack,
  readTransaction,
  removeTransaction,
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
