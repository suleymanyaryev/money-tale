import { create } from 'zustand'
import type { CellChange, GridRow } from '../logic/cell-value'
import type { Folded } from '../logic/folded'

/** The grid: which cell is selected or edited, and what could not be kept. */
export const useGrid = create<{
  selected: { rowId: string; col: number } | undefined
  /** The text the edited cell starts with. Undefined while no cell is edited. */
  editing: string | undefined
  /** The edited cell showed the wallet of its row when the edit began. */
  showedWallet: boolean
  /** What More held for want of columns when the edit began. */
  startedFolded: Folded
  /** What was typed and could not be read, by `rowId:field`. It stays in its cell. Accept refuses a value of a proposal here too. */
  rejected: Record<
    string,
    {
      /** Missing when the value that the cell holds is refused. */
      text?: string
      reason: string
      /** Both of the first edit that was refused. */
      showedWallet?: boolean
      startedFolded?: Folded
    }
  >
  /** The last value to be kept. Its change is undefined if it was refused. */
  keeping: { row: GridRow; change: Promise<CellChange | undefined> } | undefined
  /** The columns there is no room for. */
  folded: Folded
}>(() => ({
  selected: undefined,
  editing: undefined,
  showedWallet: false,
  startedFolded: [],
  rejected: {},
  keeping: undefined,
  folded: [],
}))
