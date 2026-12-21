import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'

export function selectCell(rowId: string, col: number) {
  useGrid.setState({ selected: { rowId, col }, editing: undefined })
}

/** Returns false when the batch has no row. */
export function selectLastRow() {
  const last = useBatch.getState().ids.at(-1)
  if (last) {
    selectCell(last, 0)
  }
  return last !== undefined
}

export function focusQuickLine() {
  document.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus()
}

export function goToQuickLine() {
  useGrid.setState({ selected: undefined, editing: undefined })
  focusQuickLine()
}

/** The selected cell, or the first one, or the date field when the batch is empty. */
export function focusBatch() {
  const cell = document.querySelector<HTMLElement>('[aria-label="Batch"] [tabindex="0"]')
  ;(cell ?? document.querySelector<HTMLElement>('#date-for-all'))?.focus()
}
