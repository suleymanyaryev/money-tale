import { readScanLists } from '@/db/proposals'
import { startPaneOnceShown } from '@/shared/panes/pane-moves'
import { proposalHeaderId, proposedFields, proposedHeader } from '../logic/proposal'
import { proposalWarnings } from '../logic/proposal-warnings'
import { withPaths } from '../logic/told-apart'
import { holdsAddPane, useScanQueue, type ReadyScan } from '../stores/scan-queue'
import { forgetRefusals } from './entered-actions'
import { failScan } from './fail-scan'
import { focusWhenDrawn } from './focus-when-drawn'
import { clearSelection, hasAddPaneKeyboard, selectCell } from './grid-selection'
import { showRowsTab } from './photo-tab'
import { earlierLines } from './proposal'
import { putScan, removeScan } from './scan-queue'

export const cannotReadOwnData = 'The app could not read its own data for the scan.'

/**
 * Opens the proposal of the first receipt that is ready, with the cursor on the item of its first
 * row, unless another one is open. The keyboard stays where the user is, and the add pane then
 * starts on that item when they come to it.
 *
 * `goneId` is the open one that was just accepted or discarded. It shows until the next one has its
 * rows, so that nothing else shows between them, and the next one takes the keyboard.
 */
export async function showNextProposal(goneId?: string): Promise<void> {
  const { queue } = useScanQueue.getState()
  const isTaken = queue.some(
    (scan) =>
      scan.id !== goneId && (scan.state === 'open' || (scan.state === 'ready' && scan.isOpening)),
  )
  if (isTaken) {
    return
  }
  const ready = queue.find((scan) => scan.state === 'ready')
  if (!ready) {
    if (goneId) {
      startPaneOnceShown(holdsAddPane(useScanQueue.getState(), goneId) ? 2 : 3)
      removeScan(goneId)
    }
    return
  }
  const opening = { ...ready, isOpening: true }
  putScan(opening)
  let proposal: Awaited<ReturnType<typeof buildProposal>>
  try {
    proposal = await buildProposal(opening)
  } catch (error) {
    console.error('Could not show the proposal', error)
    failScan(opening, cannotReadOwnData)
    return showNextProposal(goneId)
  }
  // Stopped or dropped while the database was asked.
  if (!useScanQueue.getState().queue.includes(opening)) {
    return
  }
  const takesKeyboard = goneId !== undefined || hasAddPaneKeyboard()
  if (takesKeyboard) {
    startPaneOnceShown(2)
  }
  forgetRefusals([proposalHeaderId])
  showRowsTab()
  const { id, files, top } = opening
  useScanQueue.setState((state) => ({
    queue: state.queue
      .filter((scan) => scan.id !== goneId)
      .map((scan) =>
        scan === opening
          ? { id, files, top, state: 'open', shownAt: performance.now(), ...proposal }
          : scan,
      ),
  }))
  const [first] = proposal.rows
  if (takesKeyboard && first) {
    selectCell(first.id, 0)
    return
  }
  clearSelection()
  if (takesKeyboard) {
    focusWhenDrawn('slip')
  }
}

/** From the lists as they are now: a scan takes long, and the receipt before may have added to them. */
async function buildProposal({ reading, top }: ReadyScan) {
  const lists = await readScanLists()
  const header = proposedHeader(reading, lists.shops, top)
  // No transaction has a shop that waits for Accept.
  const earlier = await earlierLines(header.newNames ? null : header.shopId)
  const rowLists = { ...lists, categories: withPaths(lists.categories) }
  return {
    header,
    rows: reading.lines.map((line) => ({
      ...proposedFields(line, rowLists, earlier),
      id: `proposed-${crypto.randomUUID()}`,
    })),
    warnings: proposalWarnings(reading),
  }
}
