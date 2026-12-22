import * as receipts from '@/db/receipts'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { attempt } from '@/shared/undo/undo-actions'
import { headerRowId } from '../logic/slip'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useNextFocus } from '../stores/next-focus'
import { leaveBatch } from './batch-actions'
import { unfoldOpenReceipt } from './fold-receipt'
import { keepEditedField } from './keep-edited-field'
import { openAdd, showAddPane } from './open-add'

export async function startReceipt(top: { date: string; walletId: string }) {
  keepEditedField()
  showAddPane()
  await attempt('Could not start the receipt', async () => {
    await receipts.startReceipt({
      ...top,
      shopId: null,
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    })
    // The rows of the batch leave the grid while the receipt is open.
    useGrid.setState({ selected: undefined, editing: undefined })
    useNextFocus.setState({ part: 'slip' })
  })
}

type Left = Awaited<ReturnType<typeof receipts.closeReceipt>>

function leaveReceipt(left: Left) {
  useGrid.setState({ selected: undefined, editing: undefined })
  const { ids, empty } = useBatch.getState()
  leaveBatch([headerRowId, ...ids.filter((id) => empty[id]?.onReceipt)])
  useBatch.setState((batch) => ({
    newLine: undefined,
    receipts: left && 'id' in left ? [...new Set([...batch.receipts, left.id])] : batch.receipts,
  }))
}

export async function closeReceipt() {
  keepEditedField()
  // By the active pane, as the palette has the focus itself. Pane 2 loses the slip and the lines.
  const fieldGoes = usePaneStore.getState().activeNumber === 2
  showAddPane()
  await attempt('Could not close the receipt', async () => {
    leaveReceipt(await receipts.closeReceipt())
    if (fieldGoes) {
      useNextFocus.setState({ part: 'cards' })
    }
  })
}

export async function continueReceipt(id: string) {
  openAdd()
  await attempt('Could not continue the receipt', async () => {
    const left = await receipts.continueReceipt(id)
    unfoldOpenReceipt()
    // Continuing the open one only goes back to it, so its rows that are not saved stay.
    if (!(left && 'id' in left && left.id === id)) {
      leaveReceipt(left)
    }
  })
}
