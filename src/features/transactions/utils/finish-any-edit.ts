import { useGrid } from '../stores/grid'
import { focusEditedCell } from './grid-selection'
import { finishEdit } from './keep-edited-field'

/** A click elsewhere, the palette and a dialog take the keyboard from a cell without ending its edit. */
export async function finishAnyEdit() {
  await finishEdit()
  if (useGrid.getState().editing === undefined) {
    return
  }
  focusEditedCell()
  await finishEdit()
}
