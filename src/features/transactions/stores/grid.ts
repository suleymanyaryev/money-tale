import { create } from 'zustand'
import type { CellChange, GridRow } from '../logic/cell-value'

/** The grid: which cell is selected or edited, and what could not be kept. */
export const useGrid = create<{
  selected: { rowId: string; col: number } | undefined
  /** The text the edited cell starts with. Undefined while no cell is edited. */
  editing: string | undefined
  /** The edited cell showed the wallet of its row when the edit began. */
  showedWallet: boolean
  /** More held the event and the note when the edit began. */
  startedFolded: boolean
  /** What was typed and could not be read, by `rowId:field`. It stays in its cell. */
  rejected: Record<
    string,
    {
      text: string
      reason: string
      /** Both of the first edit that was refused. */
      showedWallet?: boolean
      startedFolded?: boolean
    }
  >
  /** The last value to be kept. Its change is undefined if it was refused. */
  keeping: { row: GridRow; change: Promise<CellChange | undefined> } | undefined
  /** There is no room for the Event and Note columns, so More holds the event and the note. */
  folded: boolean
}>(() => ({
  selected: undefined,
  editing: undefined,
  showedWallet: false,
  startedFolded: false,
  rejected: {},
  keeping: undefined,
  folded: false,
}))
