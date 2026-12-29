import type { DetailField } from '../logic/details'
import type { TransferField } from '../logic/transfer-details'
import { useDetails } from '../stores/details'
import { openTransaction } from './choose-transaction'
import { holdDetailsCursor } from './details-state'

export function selectField(field: DetailField | TransferField) {
  useDetails.setState({ field, editing: undefined, focus: true })
}

export function focusDetails(pane: HTMLElement) {
  holdDetailsCursor()
  pane.querySelector<HTMLElement>(':scope [aria-label="Fields"] [tabindex="0"]')?.focus()
}

export function enterDetails(id: string) {
  openTransaction(id)
  holdDetailsCursor()
}
