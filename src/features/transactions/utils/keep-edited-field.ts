import { useCommandStore } from '@/shared/commands/commands'
import type { CellChange, GridRow } from '../logic/cell-value'
import { useGrid } from '../stores/grid'

/**
 * The field being edited is about to go. Moving the focus to the element around it ends the edit,
 * which keeps its value as any move away by the prefix does.
 */
export function keepEditedField() {
  const field = document.activeElement
  if (field?.closest('[data-pane="2"]')) {
    field.closest<HTMLElement>('[tabindex]')?.focus()
  }
}

export const noteKeeping = (row: GridRow, change: Promise<CellChange | undefined>) =>
  useGrid.setState({ keeping: { row, change } })

/** Waits until the value of the field being edited is stored or refused. */
export async function finishEdit() {
  useGrid.setState({ keeping: undefined })
  // An editor left by the keyboard keeps its value only while the prefix is armed.
  useCommandStore.setState({ armed: true })
  keepEditedField()
  useCommandStore.setState({ armed: false })
  const { keeping } = useGrid.getState()
  const change = await keeping?.change
  return { row: keeping?.row, change, refused: keeping !== undefined && !change }
}
