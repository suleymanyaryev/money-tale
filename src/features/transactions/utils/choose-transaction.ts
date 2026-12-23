import { transactionStop } from '../logic/day-entries'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { keepEditedField } from './keep-edited-field'

export interface ListedPart {
  id: string
  transferId: string | null
}

export function chooseTransaction(id: string) {
  useList.setState({ chosen: id, receiptRow: undefined, paneOpen: true })
  useDetails.setState({ editing: undefined, focus: false })
  // Safari does not focus a button when it is clicked.
  const rowId = CSS.escape(transactionStop(id))
  document.querySelector<HTMLElement>(`#${rowId}`)?.focus()
}

/** Shows its details, also when the advanced search has their place. */
export function openTransaction(id: string) {
  useList.setState({ searchFormOpen: false })
  chooseTransaction(id)
}

/** A transfer is listed when any of its parts is. */
export function forgetUnlisted(chosen: ListedPart | undefined, listed: ListedPart[]) {
  const isListed = listed.some(
    ({ id, transferId }) =>
      id === chosen?.id || (transferId !== null && transferId === chosen?.transferId),
  )
  if (!chosen || isListed) {
    return
  }

  keepEditedField()
  useList.setState({ chosen: undefined })
}
