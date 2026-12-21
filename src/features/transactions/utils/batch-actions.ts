import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { goToQuickLine, selectCell } from './grid-selection'

/** The transactions stay saved, and the list still shows them. */
export function clearBatch() {
  const hadCell = useGrid.getState().selected !== undefined
  useBatch.setState({ ids: [], empty: {} })
  useGrid.setState({ rejected: {} })
  if (hadCell) {
    goToQuickLine()
  }
}

export function addEmptyRow() {
  const id = `empty-${crypto.randomUUID()}`
  useBatch.setState(({ ids, empty }) => ({
    ids: [...ids, id],
    empty: { ...empty, [id]: { itemId: null, amount: null, categoryId: null, note: '' } },
  }))
  // Not openAdd, which would move the cursor to the quick line.
  useList.setState({ chosen: undefined, month: undefined, paneOpen: true })
  selectCell(id, 0)
}
