import { gridFields, rejectionKey, type GridRow } from '../logic/cell-value'
import { repeated, type EmptyRow } from '../logic/grid-rows'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { focusFirstField, selectCell } from './grid-selection'
import { showAddPane } from './open-add'

export function leaveBatch(gone: string[]) {
  useBatch.setState(({ ids, empty }) => ({
    ids: ids.filter((id) => !gone.includes(id)),
    empty: Object.fromEntries(Object.entries(empty).filter(([id]) => !gone.includes(id))),
  }))
  useGrid.setState(({ rejected }) => ({
    rejected: Object.fromEntries(
      Object.entries(rejected).filter(([key]) =>
        gone.every((id) => !key.startsWith(rejectionKey(id, ''))),
      ),
    ),
  }))
}

/**
 * The transactions stay saved, and the list still shows them. The open receipt stays with its rows
 * that are not saved yet.
 */
export function clearBatch() {
  const { ids, empty } = useBatch.getState()
  const gone = ids.filter((id) => !empty[id]?.onReceipt)
  const { selected } = useGrid.getState()
  leaveBatch(gone)
  if (selected && gone.includes(selected.rowId)) {
    focusFirstField()
  }
}

function addUnsaved(row: EmptyRow) {
  const id = `empty-${crypto.randomUUID()}`
  useBatch.setState(({ ids, empty }) => ({ ids: [...ids, id], empty: { ...empty, [id]: row } }))
  // Not openAdd, which would move the cursor to the quick line.
  showAddPane()
  return id
}

export function addEmptyRow(onReceipt: boolean) {
  const id = addUnsaved({ itemId: null, amount: null, categoryId: null, note: '', onReceipt })
  selectCell(id, 0)
}

export function repeatRow(row: GridRow, onReceipt: boolean) {
  const rowId = addUnsaved(repeated(row, onReceipt))
  useGrid.setState({ selected: { rowId, col: gridFields.indexOf('amount') }, editing: '' })
}
