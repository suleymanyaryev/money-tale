import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { deleteWithUndo } from './delete-transaction'

export function selectCell(rowId: string, col: number) {
  useGrid.setState({ selected: { rowId, col }, editing: undefined })
}

export function focusQuickLine() {
  document.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus()
}

/** For a batch that has lost its rows, so the keyboard stays in the add pane. */
export function focusDateField() {
  useGrid.setState({ selected: undefined, editing: undefined })
  document.querySelector<HTMLElement>('#date-for-all')?.focus()
}

/** Moves the selection off the row first, so the keys keep working once it is gone. */
export function deleteSelectedRow() {
  const { selected } = useGrid.getState()
  const { ids } = useBatch.getState()
  if (!selected) {
    return
  }
  const at = ids.indexOf(selected.rowId)
  const next = ids[at + 1] ?? ids[at - 1]
  if (next) {
    selectCell(next, selected.col)
  } else {
    focusDateField()
  }
  void deleteWithUndo(selected.rowId)
}

/** The selected cell, or the first one, or the date field when the batch is empty. */
export function focusBatch() {
  const cell = document.querySelector<HTMLElement>('[aria-label="Batch"] [tabindex="0"]')
  ;(cell ?? document.querySelector<HTMLElement>('#date-for-all'))?.focus()
}
