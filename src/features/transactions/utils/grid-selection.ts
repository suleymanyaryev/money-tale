import { useGrid } from '../stores/grid'

export function selectCell(rowId: string, col: number) {
  useGrid.setState({ selected: { rowId, col }, editing: undefined })
}

export const dateFieldId = 'date-for-all'

export function focusQuickLine(pane: HTMLElement) {
  pane.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus()
}

/** For a batch that has lost its rows, so the keyboard stays in the add pane. */
export function focusDateField() {
  useGrid.setState({ selected: undefined, editing: undefined })
  document.querySelector<HTMLElement>(`#${dateFieldId}`)?.focus()
}

export function focusBatch(pane: HTMLElement) {
  const cell = pane.querySelector<HTMLElement>(':scope [aria-label="Batch"] [tabindex="0"]')
  ;(cell ?? pane.querySelector<HTMLElement>(`#${dateFieldId}`))?.focus()
}
