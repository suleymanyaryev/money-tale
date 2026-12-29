import { slipFields } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { unfoldOpenReceipt } from './fold-receipt'

export function selectCell(rowId: string, col: number) {
  // A line of the open receipt shows in the list too.
  unfoldOpenReceipt()
  useGrid.setState({ selected: { rowId, col }, editing: undefined })
}

export const clearSelection = () => useGrid.setState({ selected: undefined, editing: undefined })

export const endGridEdit = () => useGrid.setState({ editing: undefined })

export const topDateId = 'date-for-all'

export function focusQuickLine(pane: HTMLElement) {
  pane.querySelector<HTMLElement>('[aria-label="Quick line"]')?.focus()
}

// The slip of an open receipt stands in the place of the top row.
const firstField = `#${topDateId}, #${slipFields[0].id}`

/** For a grid that has lost its rows, so the keyboard stays in the add pane. */
export function focusFirstField() {
  clearSelection()
  document.querySelector<HTMLElement>(firstField)?.focus()
}

const gridRowIds = () =>
  [...document.querySelectorAll<HTMLElement>('[aria-label="Just entered"] [data-row]')].map(
    ({ dataset }) => dataset.row!,
  )

/** For a selected row that is about to go, so the keys keep working when it has. */
export function leaveSelectedRow({ rowId, col }: { rowId: string; col: number }) {
  const ids = gridRowIds()
  const at = ids.indexOf(rowId)
  const next = ids[at + 1] ?? ids[at - 1]
  if (next) {
    const cells = document.querySelectorAll<HTMLElement>(
      `[data-row="${CSS.escape(next)}"] [data-col]`,
    )
    const cols = [...cells].map(({ dataset }) => Number(dataset.col))
    // A transfer has no cell to select in some columns.
    selectCell(next, cols.find((shown) => shown >= col) ?? cols.at(-1)!)
  } else {
    focusFirstField()
  }
}

export function focusEntered(pane: HTMLElement) {
  const cell = pane.querySelector<HTMLElement>(':scope [aria-label="Just entered"] [tabindex="0"]')
  ;(cell ?? pane.querySelector<HTMLElement>(firstField))?.focus()
}
