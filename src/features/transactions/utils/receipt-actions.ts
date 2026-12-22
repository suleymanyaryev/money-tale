import * as receipts from '@/db/receipts'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { attempt } from '@/shared/undo/undo-actions'
import { headerRowId } from '../logic/slip'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useNextFocus } from '../stores/next-focus'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { leaveBatch } from './batch-actions'
import { unfoldOpenReceipt } from './fold-receipt'
import { keepEditedField } from './keep-edited-field'
import { openAdd, showAddPane } from './open-add'

type SwitchTo = ReturnType<typeof useReceiptSwitch.getState>['to']

async function holdEnterUntil(to: SwitchTo, work: () => Promise<void>) {
  useReceiptSwitch.setState({ to })
  try {
    await work()
  } catch (error) {
    useReceiptSwitch.setState({ to: undefined, enterWaits: false })
    throw error
  }
}

const switchReceipt = (to: SwitchTo, failure: string, work: () => Promise<void>) =>
  attempt(failure, () => holdEnterUntil(to, work))

/** Undoes the leaving of a line. `removed` is the receipt that went with it, which may open again. */
export async function returnLine(
  removed: { row: { id: string }; wasOpen: boolean } | undefined,
  work: () => Promise<'open' | 'closed' | undefined>,
) {
  if (!removed?.wasOpen) {
    await work()
    return
  }
  await holdEnterUntil({ id: removed.row.id }, async () => {
    if ((await work()) !== 'open') {
      useReceiptSwitch.setState({ to: undefined })
      return
    }
    const { ids, empty } = useBatch.getState()
    const rowId = useGrid.getState().selected?.rowId
    // The rows of the batch leave the grid if the slip was closed since.
    if (rowId && ids.includes(rowId) && !empty[rowId]?.onReceipt) {
      useGrid.setState({ selected: undefined, editing: undefined })
    }
  })
}

export function endSwitch(shown: { id: string | null } | undefined) {
  const { to } = useReceiptSwitch.getState()
  const kind = shown ? 'new' : 'none'
  const arrived = typeof to === 'object' ? shown?.id === to.id : to === kind
  if (arrived) {
    useReceiptSwitch.setState({ to: undefined })
  }
}

export async function startReceipt(top: { date: string; walletId: string }) {
  keepEditedField()
  showAddPane()
  await switchReceipt('new', 'Could not start the receipt', async () => {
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
  await switchReceipt('none', 'Could not close the receipt', async () => {
    leaveReceipt(await receipts.closeReceipt())
    if (fieldGoes) {
      useNextFocus.setState({ part: 'cards' })
    }
  })
}

export async function continueReceipt(id: string) {
  openAdd()
  await switchReceipt({ id }, 'Could not continue the receipt', async () => {
    const left = await receipts.continueReceipt(id)
    unfoldOpenReceipt()
    // Continuing the open one only goes back to it, so its rows that are not saved stay.
    if (!(left && 'id' in left && left.id === id)) {
      leaveReceipt(left)
    }
  })
}
