import type { GridRow } from '../logic/cell-value'
import type { OpenReceipt } from '../logic/slip'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { addEmptyRow } from './batch-actions'
import { repeatRow } from './repeat-row'

/** Adds the row asked for while a receipt was opening or closing, once the grid shows the change. */
export function addWaitingRow(receipt: OpenReceipt | undefined, rows: GridRow[]) {
  const { to, rowWaits } = useReceiptSwitch.getState()
  // A stored receipt has lines, so none means they are not read yet.
  const linesRead = !receipt?.id || rows.length > 0
  if (!rowWaits || to || !linesRead) {
    return
  }
  useReceiptSwitch.setState({ rowWaits: undefined })
  const onReceipt = receipt !== undefined
  const last = rows.at(-1)
  if (rowWaits === 'empty') {
    void addEmptyRow(onReceipt)
  } else if (last) {
    void repeatRow(last, onReceipt)
  }
}
