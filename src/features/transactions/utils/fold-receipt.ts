import { useList } from '../stores/list'
import { leaveDetails } from './details-state'

export function noteReceiptRow(id: string) {
  useList.setState({ receiptRow: id, chosen: undefined })
  leaveDetails()
}

export function setReceiptUnfolded(id: string, unfolded: boolean) {
  useList.setState((state) => ({ unfolded: { ...state.unfolded, [id]: unfolded } }))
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
