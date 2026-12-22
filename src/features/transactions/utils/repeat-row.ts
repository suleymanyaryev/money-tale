import { useCommandStore } from '@/shared/commands/commands'
import { gridFields, type GridRow } from '../logic/cell-value'
import { followHeader, repeated } from '../logic/grid-rows'
import { headerRowId } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { addUnsaved } from './batch-actions'
import { keepEditedField } from './keep-edited-field'

/** A value being edited is kept first. If it is refused, it stays in its cell and no row is added. */
export async function repeatRow(row: GridRow, onReceipt: boolean) {
  useGrid.setState({ keeping: undefined })
  // An editor left by the keyboard keeps its value only while the prefix is armed.
  useCommandStore.setState({ armed: true })
  keepEditedField()
  useCommandStore.setState({ armed: false })
  const { keeping } = useGrid.getState()
  const change = await keeping?.change
  if (keeping && !change) {
    return
  }
  // The live query may not have the change yet.
  let latest = row
  if (keeping?.row.id === row.id) {
    latest = { ...row, ...change }
  } else if (keeping?.row.id === headerRowId) {
    latest = followHeader(row, keeping.row, change!)
  }
  const rowId = addUnsaved(repeated(latest, onReceipt))
  useGrid.setState({ selected: { rowId, col: gridFields.indexOf('amount') }, editing: '' })
}
