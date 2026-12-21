import { useDetails } from '../stores/details'
import { chooseTransaction } from './choose-transaction'

/** The cursor goes to the current field of the pane, once the pane has shown. */
function focusDetails() {
  requestAnimationFrame(() => {
    const field = String(useDetails.getState().at)
    document
      .querySelector<HTMLElement>(
        `section[aria-label="Transaction"] [data-field="${CSS.escape(field)}"]`,
      )
      ?.focus()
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
