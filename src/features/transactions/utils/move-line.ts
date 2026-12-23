import { addToReceipt, takeOutOfReceipt, undoAddToReceipt, undoTakeOut } from '@/db/receipts'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { returnToBatch } from './batch-actions'
import { noteRowsEntered } from './entering-visit'
import { setReceiptUnfolded, unfoldOpenReceipt } from './fold-receipt'
import { leaveSelectedRow } from './grid-selection'
import { returnLine } from './receipt-actions'

export async function takeOut(id: string, inAddPane: boolean) {
  await attempt('Could not take the line out of the receipt', async () => {
    const { selected } = useGrid.getState()
    if (selected?.rowId === id) {
      leaveSelectedRow(selected)
    }
    const taken = await takeOutOfReceipt(id)
    // Only what changes in the add pane counts for the backup offer.
    if (inAddPane) {
      noteRowsEntered()
    }
    showMessage('Taken out of the receipt.', () =>
      undo(async () => {
        await returnLine(taken.receipt, () => undoTakeOut(taken))
        setReceiptUnfolded(taken.place.receiptId, true)
      }),
    )
  })
}

export async function addIn(id: string) {
  await attempt('Could not add the transaction to the receipt', async () => {
    const added = await addToReceipt(id)
    const place = useBatch.getState().ids.indexOf(id)
    useBatch.setState(({ ids }) => ({ ids: ids.filter((other) => other !== id) }))
    unfoldOpenReceipt()
    // The list follows the date of the receipt, which the line has now.
    useList.setState({ month: undefined })
    showMessage('Added to the receipt.', () =>
      undo(async () => {
        await undoAddToReceipt(added)
        returnToBatch(id, place)
      }),
    )
  })
}
