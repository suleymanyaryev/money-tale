import type { DetailField } from '../logic/details'
import type { TransferField } from '../logic/transfer-details'
import { useDetails } from '../stores/details'
import { chooseTransaction } from './choose-transaction'

export function selectField(field: DetailField | TransferField) {
  useDetails.setState({ field, editing: undefined, focus: true })
}

export function focusDetails(pane: HTMLElement) {
  useDetails.setState({ focus: true })
  pane.querySelector<HTMLElement>(':scope [aria-label="Fields"] [tabindex="0"]')?.focus()
}

export function enterDetails(id: string) {
  chooseTransaction(id)
  useDetails.setState({ focus: true })
}
