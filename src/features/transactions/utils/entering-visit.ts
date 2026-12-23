import { offerBackup } from '@/features/backup'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'

export const noteRowsEntered = () => useBatch.setState({ rowsEntered: true })

export async function leaveEnteringPlace() {
  // Tapping away from a cell stores it only now.
  await useGrid.getState().keeping?.change
  const { rowsEntered } = useBatch.getState()
  if (!rowsEntered) {
    return
  }
  useBatch.setState({ rowsEntered: false })
  await offerBackup(rowsEntered)
}
