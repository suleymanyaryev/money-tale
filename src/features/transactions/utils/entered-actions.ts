import type { NewName } from '@/shared/names/new-name'
import { rejectionKey } from '../logic/cell-value'
import type { EmptyRow } from '../logic/grid-rows'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { focusFirstField, selectCell } from './grid-selection'
import { finishEdit } from './keep-edited-field'
import { showAddPane } from './open-add'
import { addProposedRow } from './proposal'

export function leaveEntered(gone: string[]) {
  useEntered.setState(({ ids, empty }) => ({
    ids: ids.filter((id) => !gone.includes(id)),
    empty: Object.fromEntries(Object.entries(empty).filter(([id]) => !gone.includes(id))),
  }))
  forgetRefusals(gone)
}

/** What the cells of these rows refused. */
export function forgetRefusals(gone: string[]) {
  useGrid.setState(({ rejected }) => ({
    rejected: Object.fromEntries(
      Object.entries(rejected).filter(([key]) =>
        gone.every((id) => !key.startsWith(rejectionKey(id, ''))),
      ),
    ),
  }))
}

/** For undo. `place` is where the row was, or -1 if it was not in just entered. */
export function returnToEntered(id: string, place: number) {
  if (place !== -1) {
    useEntered.setState(({ ids }) => ({ ids: ids.toSpliced(Math.min(place, ids.length), 0, id) }))
  }
}

/** The transactions stay saved, and the list still shows them. */
export function clearEntered() {
  const { ids, empty } = useEntered.getState()
  const gone = ids.filter((id) => !Object.hasOwn(empty, id))
  const { selected } = useGrid.getState()
  leaveEntered(gone)
  useEntered.setState({ receipts: [] })
  if (selected && gone.includes(selected.rowId)) {
    focusFirstField()
  }
}

/** For data that was replaced: a row not saved yet may name a wallet that is gone. */
export const forgetEntered = () =>
  useEntered.setState({
    ids: [],
    empty: {},
    swapped: {},
    receipts: [],
    newLine: undefined,
    rowsEntered: false,
  })

/** Joins the proposal while one is open. `newNames` are those of a proposed row that is repeated. */
export function addUnsaved(row: EmptyRow, newNames?: NewName[]) {
  const id = `empty-${crypto.randomUUID()}`
  if (openProposal(useScanQueue.getState())) {
    addProposedRow(id, row, newNames)
  } else {
    useEntered.setState(({ ids, empty }) => ({ ids: [...ids, id], empty: { ...empty, [id]: row } }))
  }
  // Not openAdd, which would move the cursor to the quick line.
  showAddPane()
  return id
}

/** A value being edited is kept first. If it is refused, it stays in its cell and no row is added. */
export async function addEmptyRow(onReceipt: boolean) {
  const { refused } = await finishEdit()
  if (refused) {
    return
  }
  const id = addUnsaved({ itemId: null, amount: null, categoryId: null, note: '', onReceipt })
  selectCell(id, 0)
}
