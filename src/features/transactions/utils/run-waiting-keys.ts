import type { GridRow } from '../logic/cell-value'
import type { OpenReceipt } from '../logic/slip'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { stepDate } from './add-pane-settings'
import { addEmptyRow } from './entered-actions'
import { stepReceiptDate } from './edit-slip'
import { repeatRow } from './repeat-row'

/** Does what was asked for while a receipt was opening or closing, once the grid shows the change. */
export function runWaitingKeys(receipt: OpenReceipt | undefined, rows: GridRow[], today: string) {
  const { to, rowWaits, daysWait } = useReceiptSwitch.getState()
  if (to) {
    return
  }
  const onReceipt = receipt !== undefined
  if (daysWait !== 0) {
    void (onReceipt ? stepReceiptDate(daysWait) : stepDate(daysWait, today))
    useReceiptSwitch.setState({ daysWait: 0 })
  }
  // A stored receipt has lines, so none means they are not read yet.
  const linesRead = !receipt?.id || rows.length > 0
  if (!rowWaits || !linesRead) {
    return
  }
  useReceiptSwitch.setState({ rowWaits: undefined })
  const last = rows.at(-1)
  if (rowWaits === 'empty') {
    void addEmptyRow(onReceipt)
  } else if (last) {
    void repeatRow(last, onReceipt)
  }
}
