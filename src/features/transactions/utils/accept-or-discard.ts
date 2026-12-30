import { acceptProposal, readOtherLists, readScanLists, type ProposedRow } from '@/db/proposals'
import { attempt } from '@/shared/undo/undo-actions'
import { gridFields, rejectionKey } from '../logic/cell-value'
import { proposalHeaderId, type ProposalRow } from '../logic/proposal'
import { proposalFault } from '../logic/proposal-fault'
import { slipFields } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { useSearchLine } from '../stores/search-line'
import { forgetRefusedHeld, keepsOfNewRow, refuseHeld } from './edit-cell'
import { keepOfHeader } from './edit-proposal-header'
import { noteRowsEntered } from './entering-visit'
import { finishAnyEdit } from './finish-any-edit'
import { clearSelection, selectCell } from './grid-selection'
import { unlessInProgress } from './in-progress'
import { showCurrentMonth } from './list-view'
import { showAcceptedReceipt } from './receipt-actions'
import { showNextProposal } from './show-proposal'

const rowsOfScan = () => openProposal(useScanQueue.getState())?.rows ?? []

/** In milliseconds. A quick second press must not accept the next proposal unseen. */
const timeToSee = 500

/** Saves the proposal, unless a value in it is refused. */
export const acceptScan = () =>
  unlessInProgress([proposalHeaderId], async () => {
    const shown = openProposal(useScanQueue.getState())
    if (!shown || performance.now() - shown.shownAt < timeToSee) {
      return
    }
    await keepWhatIsTyped()
    await attempt('Could not accept the scan', async () => {
      // Not those on the screen, which may lack a name that was just made.
      const [scanLists, otherLists] = await Promise.all([readScanLists(), readOtherLists()])
      // Dropped meanwhile, when a backup was restored.
      const proposal = openProposal(useScanQueue.getState())
      if (!proposal) {
        return
      }
      refuseFault(proposalFault(proposal, { ...scanLists, ...otherLists }))
      if (goToRefused()) {
        return
      }
      const id = await acceptProposal(
        proposal.header,
        proposal.rows.map((row) => toSave(row)),
      )
      noteRowsEntered()
      await showAcceptedReceipt(id)
      // A search stays where it was, as it does behind a typed line.
      if (useSearchLine.getState().applied.length === 0) {
        showCurrentMonth()
      }
      await showNextProposal(proposal.id)
    })
  })

export const discardScan = () =>
  unlessInProgress([proposalHeaderId], async () => {
    const { id } = openProposal(useScanQueue.getState())!
    clearSelection()
    // A name that a field is still making would come into the header of the next proposal.
    await keepOfHeader()
    await showNextProposal(id)
  })

function refuseFault(fault: ReturnType<typeof proposalFault>) {
  forgetRefusedHeld()
  if (!fault) {
    return
  }
  const { rowId, field, reason } = fault
  const isFolded =
    rowId !== proposalHeaderId && useGrid.getState().folded.some((column) => column === field)
  refuseHeld(rowId, isFolded ? 'more' : field, reason)
}

async function keepWhatIsTyped() {
  await finishAnyEdit()
  // Those before the last one may still be making a name.
  await Promise.all([keepOfHeader(), ...rowsOfScan().map(({ id }) => keepsOfNewRow(id))])
}

/** Puts the cursor on the first value that was refused. False when there is none. */
function goToRefused() {
  const { rejected } = useGrid.getState()
  const inHeader = slipFields.find(
    ({ field }) => rejected[rejectionKey(proposalHeaderId, field)] !== undefined,
  )
  if (inHeader) {
    const field = document.querySelector<HTMLElement>(`#${inHeader.id}`)
    // It opens as it gets the keyboard, which it may have from the edit that just ended.
    field?.blur()
    field?.focus()
    return true
  }
  for (const { id } of rowsOfScan()) {
    const col = gridFields.findIndex((field) => rejected[rejectionKey(id, field)] !== undefined)
    if (col !== -1) {
      selectCell(id, col)
      return true
    }
  }
  return false
}

/** By name, as a proposed row also has what only the screen needs. */
const toSave = (row: ProposalRow): ProposedRow => ({
  printedText: row.printedText,
  newNames: row.newNames,
  itemId: row.itemId,
  productId: row.productId,
  categoryId: row.categoryId,
  quantity: row.quantity,
  unitId: row.unitId,
  sizeQuantity: row.sizeQuantity,
  sizeUnitId: row.sizeUnitId,
  // A row without one is refused before.
  amount: row.amount!,
  priceBeforeDiscount: row.priceBeforeDiscount,
  originalAmount: row.originalAmount,
  originalCurrency: row.originalCurrency,
  refund: row.refund,
  rate: row.rate,
  walletId: row.walletId,
  eventId: row.eventId,
  personIds: row.personIds,
  tagIds: row.tagIds,
  note: row.note,
  toFinish: row.toFinish ?? false,
  periodStart: row.periodStart,
  periodEnd: row.periodEnd,
})
