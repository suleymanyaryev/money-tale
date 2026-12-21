import { useDetails } from '../stores/details'
import { chooseTransaction } from './choose-transaction'

export function selectField(at: number) {
  useDetails.setState({ at, editing: undefined, focus: true })
}

export function focusDetails(pane: HTMLElement) {
  useDetails.setState({ focus: true })
  pane.querySelector<HTMLElement>(':scope [aria-label="Fields"] [tabindex="0"]')?.focus()
}

export function enterDetails(id: string) {
  chooseTransaction(id)
  useDetails.setState({ focus: true })
}
