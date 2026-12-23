import type { CellEnd, GridField, GridRow } from '../logic/cell-value'
import { transferCells } from '../logic/transfer-cells'
import { editCell, editStart } from './edit-cell'
import { editTransfer, transferEditStart } from './edit-transfer'
import { noteRowsEntered } from './entering-visit'

type Lists = Parameters<typeof editCell>[3] & Parameters<typeof editTransfer>[3]

export const gridEditStart = (row: GridRow, field: GridField, lists: Lists) =>
  row.transfer
    ? transferEditStart(row.transfer, transferCells[field]!, lists)
    : editStart(row, field, lists)

export async function keepGridCell(row: GridRow, field: GridField, end: CellEnd, lists: Lists) {
  const start = gridEditStart(row, field, lists)
  const change = await (row.transfer
    ? editTransfer(row.transfer, transferCells[field]!, end, lists)
    : editCell(row, field, end, lists))
  // An empty row counts when it is saved.
  if (change && row.saved && end.text !== start) {
    noteRowsEntered()
  }
}
