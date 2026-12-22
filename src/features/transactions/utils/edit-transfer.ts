import { changeTransfer } from '@/db/transfers'
import { rejectionKey, type CellEnd } from '../logic/cell-value'
import {
  readTransferField,
  transferText,
  typedAs,
  walletsOf,
  type Transfer,
  type TypedTransferField,
} from '../logic/transfer-details'
import { useGrid } from '../stores/grid'
import { createTypedName, keepOrReject, reject } from './edit-cell'

type Lists = Parameters<typeof readTransferField>[2]

const rejectedIn = ({ out }: Transfer, field: TypedTransferField) =>
  useGrid.getState().rejected[rejectionKey(out.id, field)]

export const transferEditStart = (transfer: Transfer, field: TypedTransferField, lists: Lists) =>
  rejectedIn(transfer, field)?.text ?? transferText(transfer, field, lists)

/** Keeps what was typed for all the rows of the transfer, or marks it with the reason, as a cell of the grid. */
export async function editTransfer(
  transfer: Transfer,
  field: TypedTransferField,
  { text, create }: CellEnd,
  lists: Lists,
) {
  if (text === transferText(transfer, field, lists) && !rejectedIn(transfer, field)) {
    return
  }
  const { id, transferId } = transfer.out
  let readFrom = lists
  if (create) {
    const created = await createTypedName(typedAs[field], text, create, lists)
    if ('refusal' in created) {
      reject(id, field, text, created.refusal)
      return
    }
    readFrom = created
  }
  const { currency } = walletsOf(transfer, lists.wallets).to
  const reading = readTransferField(field, text, readFrom, currency)
  if (!reading.ok) {
    reject(id, field, text, reading.reason)
    return
  }
  await keepOrReject(
    id,
    field,
    () => text,
    () => changeTransfer(transferId!, reading.change),
  )
}
