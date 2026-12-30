import type { CellEnd, GridField, GridRow } from '../logic/cell-value'
import { transferCells } from '../logic/transfer-cells'
import { walletWord } from '../logic/wallet-word'
import { useGrid } from '../stores/grid'
import { editCell, editStart, keptUnder } from './edit-cell'
import { editTransfer, transferEditStart } from './edit-transfer'
import { noteRowsEntered } from './entering-visit'

type Lists = Parameters<typeof editCell>[3] & Parameters<typeof editTransfer>[3]

const keptAs = (row: GridRow, field: GridField) =>
  keptUnder(row.id, row.transfer ? transferCells[field]! : field)

const gridEditStart = (row: GridRow, field: GridField, lists: Lists) =>
  row.transfer
    ? transferEditStart(row.transfer, transferCells[field]!, lists)
    : editStart(row, field, lists)

export function startGridEdit(
  row: GridRow,
  field: GridField,
  typed: string | undefined,
  lists: Lists,
) {
  const { rejected, folded } = useGrid.getState()
  const rejection = rejected[keptAs(row, field)]
  const refused = rejection?.text === undefined ? undefined : rejection
  useGrid.setState({
    editing: typed ?? gridEditStart(row, field, lists),
    showedWallet: refused ? refused.showedWallet : walletWord(row.walletId, lists) !== '',
    startedFolded: refused ? refused.startedFolded : folded,
  })
}

export async function keepGridCell(row: GridRow, field: GridField, end: CellEnd, lists: Lists) {
  const { showedWallet, startedFolded } = useGrid.getState()
  // Another wallet may be in use since the edit began, and the grid may have folded or unfolded.
  // What the text was not shown with was not typed away.
  const readWith = {
    ...lists,
    folded: startedFolded,
    ...(!showedWallet && { walletInUseId: undefined }),
  }
  const start = gridEditStart(row, field, readWith)
  const change = await (row.transfer
    ? editTransfer(row.transfer, transferCells[field]!, end, readWith)
    : editCell(row, field, end, readWith))
  if (!change) {
    const key = keptAs(row, field)
    useGrid.setState(({ rejected }) => ({
      rejected: { ...rejected, [key]: { ...rejected[key]!, showedWallet, startedFolded } },
    }))
  }
  // An empty row counts when it is saved.
  if (change && row.saved && end.text !== start) {
    noteRowsEntered()
  }
}
