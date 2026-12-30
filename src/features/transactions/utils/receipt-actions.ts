import * as receipts from '@/db/receipts'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { attempt } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { CellChange } from '../logic/cell-value'
import { headerRowId, headerShows, type OpenReceipt } from '../logic/slip'
import type { Top } from '../logic/top'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { holdsAddPane, openProposal, useScanQueue } from '../stores/scan-queue'
import { leaveEntered } from './entered-actions'
import { focusWhenDrawn } from './focus-when-drawn'
import { unfoldOpenReceipt } from './fold-receipt'
import { clearSelection } from './grid-selection'
import { showLimit } from './header-changes'
import { keepEditedField } from './keep-edited-field'
import { openAdd, showAddPane } from './open-add'

type AskedFor = string | null | undefined

const dropWaits = () =>
  useReceiptSwitch.setState({ to: undefined, enterWaits: false, rowWaits: undefined, daysWait: 0 })

/** The receipt asked for is no longer waited for. */
const endSwitch = () => useReceiptSwitch.setState({ to: undefined })

const forgetHeaderChanges = () => useReceiptSwitch.setState({ header: [] })

async function holdEntryUntil(id: AskedFor, work: () => Promise<void>) {
  const to = { id }
  useReceiptSwitch.setState({ to })
  try {
    await work()
    // Another tab may change the receipt before it shows here, and then it never does.
    setTimeout(() => giveUp(to), showLimit)
  } catch (error) {
    dropWaits()
    throw error
  }
}

const switchReceipt = (id: AskedFor, failure: string, work: () => Promise<void>) =>
  attempt(failure, () => holdEntryUntil(id, work))

/** Undoes the leaving of a line. `removed` is the receipt that went with it, which may open again. */
export async function returnLine(
  removed: { row: { id: string }; wasOpen: boolean } | undefined,
  work: () => Promise<boolean | undefined>,
) {
  if (!removed?.wasOpen) {
    await work()
    return
  }
  await holdEntryUntil(removed.row.id, async () => {
    if (!(await work())) {
      endSwitch()
      return
    }
    const { ids, empty } = useEntered.getState()
    const rowId = useGrid.getState().selected?.rowId
    // The rows just entered leave the grid if the slip was closed since.
    if (rowId && ids.includes(rowId) && !empty[rowId]?.onReceipt) {
      clearSelection()
    }
  })
}

function giveUp(on: { id: AskedFor }) {
  const { to, enterWaits, rowWaits, daysWait } = useReceiptSwitch.getState()
  if (to !== on) {
    return
  }
  dropWaits()
  if (enterWaits || rowWaits || daysWait) {
    showMessage(
      'Nothing saved. The receipt did not open or close. It may have been changed in another tab.',
    )
  }
}

/** Ends the wait for what the screen shows by now. */
export function settleReceipt(shown: OpenReceipt | undefined) {
  const { to, header } = useReceiptSwitch.getState()
  if (to && shown?.id === to.id) {
    endSwitch()
  }
  const changes = header.map(({ change }) => change)
  // Together, as a later change may take back an earlier one.
  if (
    shown &&
    header.length > 0 &&
    !changes.includes(undefined) &&
    headerShows(shown, Object.assign({}, ...changes) as CellChange)
  ) {
    forgetHeaderChanges()
  }
}

export async function startReceipt(top: Top) {
  keepEditedField()
  showAddPane()
  await switchReceipt(null, 'Could not start the receipt', async () => {
    await receipts.startReceipt({
      ...top,
      shopId: null,
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    })
    // The rows just entered leave the grid while the receipt is open.
    clearSelection()
    focusWhenDrawn('slip')
  })
}

type Left = Awaited<ReturnType<typeof receipts.closeReceipt>>

function leaveReceipt(left: Left) {
  forgetHeaderChanges()
  clearSelection()
  const { ids, empty } = useEntered.getState()
  leaveEntered([headerRowId, ...ids.filter((id) => empty[id]?.onReceipt)])
  useEntered.setState((entered) => ({
    newLine: undefined,
    receipts:
      left && 'id' in left ? [...new Set([...entered.receipts, left.id])] : entered.receipts,
  }))
}

/** For a scan, whose running state is in the place of the slip by now. */
export const leaveOpenReceipt = () =>
  switchReceipt(undefined, 'Could not close the receipt', async () =>
    leaveReceipt(await receipts.closeReceipt()),
  )

export async function closeReceipt() {
  keepEditedField()
  // By the active pane, as the palette has the focus itself. Pane 2 loses the slip and the lines.
  const fieldGoes = usePaneStore.getState().activeNumber === 2
  showAddPane()
  await switchReceipt(undefined, 'Could not close the receipt', async () => {
    leaveReceipt(await receipts.closeReceipt())
    if (fieldGoes) {
      focusWhenDrawn('top-row')
    }
  })
}

/**
 * For the receipt that a proposal was saved as, which is the open one by now. The next proposal takes
 * its place in the end, so it counts among the closed ones at once.
 */
export async function showAcceptedReceipt(id: string) {
  const show = () => {
    unfoldOpenReceipt()
    leaveReceipt({ id })
    return Promise.resolve()
  }
  // Behind the next proposal it does not show, and nothing waits for it.
  await (holdsAddPane(useScanQueue.getState(), openProposal(useScanQueue.getState())?.id)
    ? show()
    : holdEntryUntil(id, show))
}

export async function continueReceipt(id: string) {
  openAdd()
  await switchReceipt(id, 'Could not continue the receipt', async () => {
    const left = await receipts.continueReceipt(id)
    unfoldOpenReceipt()
    // Continuing the open one only goes back to it, so its rows that are not saved stay.
    if (!(left && 'id' in left && left.id === id)) {
      leaveReceipt(left)
    }
  })
}
