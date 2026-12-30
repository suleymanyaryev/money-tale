import { gridFields, type GridRow } from '../logic/cell-value'
import { isRepeatable, repeated } from '../logic/grid-rows'
import { useGrid } from '../stores/grid'
import { addUnsaved } from './entered-actions'
import { afterHeaderChanges } from './header-changes'
import { finishEdit } from './keep-edited-field'
import { proposedRow } from './proposal'

/** Nothing for a row that is typed whole. A value being edited is kept first. If it is refused, it stays in its cell and no row is added. */
export async function repeatRow(row: GridRow, onReceipt: boolean) {
  if (!isRepeatable(row)) {
    return
  }
  const edit = finishEdit()
  // The live query may not have the changes yet: those of the header, or that of the row itself.
  const followed = afterHeaderChanges(row)
  const { row: edited, change, refused } = await edit
  if (refused) {
    return
  }
  const latest = row.proposed
    ? (proposedRow(row.id) ?? row)
    : { ...(await followed), ...(edited?.id === row.id && change) }
  const rowId = addUnsaved({ ...repeated(latest, onReceipt), unitFilled: true }, latest.newNames)
  useGrid.setState({ selected: { rowId, col: gridFields.indexOf('qty') }, editing: '' })
}
