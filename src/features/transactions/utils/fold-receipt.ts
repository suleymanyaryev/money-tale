import { receiptStop } from '../logic/day-entries'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'

export function noteReceiptRow(id: string) {
  useList.setState({ receiptRow: id, chosen: undefined })
  useDetails.setState({ editing: undefined, focus: false })
}

export function foldReceipt(id: string, unfolded: boolean) {
  useList.setState((state) => ({ unfolded: { ...state.unfolded, [id]: unfolded } }))
  // Safari does not focus a button when it is clicked.
  document.querySelector<HTMLElement>(`#${CSS.escape(receiptStop(id))}`)?.focus()
}

export function unfoldReceipt(id: string) {
  useList.setState((state) => ({ unfolded: { ...state.unfolded, [id]: true } }))
}

/**
 * Forgets what the user folded. That unfolds the open receipt until it closes, and the others are
 * folded anyway.
 */
export function unfoldOpenReceipt() {
  const { unfolded } = useList.getState()
  if (Object.values(unfolded).includes(false)) {
    useList.setState({
      unfolded: Object.fromEntries(Object.entries(unfolded).filter(([, chosen]) => chosen)),
    })
  }
}
