import { offerBackup } from '@/features/backup'
import { useBatch } from '../stores/batch'

export const noteRowsEntered = () => useBatch.setState({ rowsEntered: true })

export function leaveEnteringPlace() {
  const { rowsEntered } = useBatch.getState()
  if (rowsEntered) {
    useBatch.setState({ rowsEntered: false })
    void offerBackup(rowsEntered)
  }
}
