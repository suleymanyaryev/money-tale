import { offerBackup } from '@/features/backup'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'

export const noteRowsEntered = () => useEntered.setState({ rowsEntered: true })

export async function leaveEnteringPlace() {
  // Tapping away from a cell stores it only now.
  await useGrid.getState().keeping?.change
  if (!useEntered.getState().rowsEntered) {
    return
  }
  useEntered.setState({ rowsEntered: false })
  await offerBackup()
}
