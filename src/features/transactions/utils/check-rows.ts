import { nextToCheck } from '../logic/proposal'
import { useGrid } from '../stores/grid'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { selectCell } from './grid-selection'
import { finishEdit } from './keep-edited-field'
import { showAddPane } from './open-add'

/** A value being edited is kept first, which may take the mark of its row away. If it is refused, the cursor stays. */
export async function goToNextToCheck() {
  const { refused } = await finishEdit()
  const { rows = [] } = openProposal(useScanQueue.getState()) ?? {}
  const next = nextToCheck(rows, useGrid.getState().selected?.rowId)
  if (refused || !next) {
    return
  }
  showAddPane()
  selectCell(next.id, 0)
}
