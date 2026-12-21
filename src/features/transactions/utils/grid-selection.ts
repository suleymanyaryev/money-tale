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

export function goToQuickLine() {
  useGrid.setState({ selected: undefined, editing: undefined })
  document.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus()
}
