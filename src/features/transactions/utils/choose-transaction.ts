import { transactionStop } from '../logic/day-entries'
import { useList } from '../stores/list'
import { leaveDetails } from './details-state'
import { keepEditedField } from './keep-edited-field'
import { closeSearchForm } from './list-view'

export interface ListedPart {
  id: string
  transferId: string | null
}

export function chooseTransaction(id: string) {
  useList.setState({ chosen: id, receiptRow: undefined, paneOpen: true })
  leaveDetails()
  // Safari does not focus a button when it is clicked.
  const rowId = CSS.escape(transactionStop(id))
  document.querySelector<HTMLElement>(`#${rowId}`)?.focus()
}

/** Shows its details, also when the advanced search has their place. */
export function openTransaction(id: string) {
  closeSearchForm()
  chooseTransaction(id)
}

/** The pane then shows the add pane. */
export const unchooseTransaction = () => useList.setState({ chosen: undefined })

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
  unchooseTransaction()
}
