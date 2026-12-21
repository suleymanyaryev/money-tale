import { useDetails } from '../stores/details'
import { chooseTransaction } from './choose-transaction'

/**
 * The cursor goes to the current field of the pane. The pane shows only when the chosen row has
 * been read, which can come after the key, so this waits a few frames for it.
 */
function focusDetails(framesLeft = 30) {
  requestAnimationFrame(() => {
    const field = String(useDetails.getState().at)
    const cell = document.querySelector<HTMLElement>(
      `section[aria-label="Transaction"] [data-field="${CSS.escape(field)}"]`,
    )
    if (cell) {
      cell.focus()
    } else if (framesLeft > 0) {
      focusDetails(framesLeft - 1)
    }
  })
}

export function selectField(at: number) {
  useDetails.setState({ at, editing: undefined })
  focusDetails()
}

export function enterDetails(id: string) {
  chooseTransaction(id)
  focusDetails()
}
