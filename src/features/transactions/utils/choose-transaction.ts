import { transactionStop } from '../logic/day-entries'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'

export function chooseTransaction(id: string) {
  useList.setState({ chosen: id, receiptRow: undefined, paneOpen: true })
  useDetails.setState({ editing: undefined, focus: false })
  // Safari does not focus a button when it is clicked.
  const rowId = CSS.escape(transactionStop(id))
  document.querySelector<HTMLElement>(`#${rowId}`)?.focus()
}
