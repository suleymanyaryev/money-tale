import { gridFields, type GridRow } from '../logic/cell-value'
import { followHeader, repeated } from '../logic/grid-rows'
import { headerRowId } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { addUnsaved } from './batch-actions'
import { finishEdit } from './keep-edited-field'

/** A value being edited is kept first. If it is refused, it stays in its cell and no row is added. */
export async function repeatRow(row: GridRow, onReceipt: boolean) {
  const { row: edited, change, refused } = await finishEdit()
  if (refused) {
    return
  }
  // The live query may not have the change yet.
  let latest = row
  if (edited?.id === row.id) {
    latest = { ...row, ...change }
  } else if (edited?.id === headerRowId) {
    latest = followHeader(row, edited, change!)
  }
  const rowId = addUnsaved(repeated(latest, onReceipt))
  useGrid.setState({ selected: { rowId, col: gridFields.indexOf('amount') }, editing: '' })
}
