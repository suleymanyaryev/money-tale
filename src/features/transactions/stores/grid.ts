import { create } from 'zustand'
import type { CellChange } from '../logic/cell-value'

/** The batch grid: which cell is selected or edited, and what could not be kept. */
export const useGrid = create<{
  selected: { rowId: string; col: number } | undefined
  /** The text the edited cell starts with. Undefined while no cell is edited. */
  editing: string | undefined
  /** What was typed and could not be read, by `rowId:field`. It stays in its cell. */
  rejected: Record<string, { text: string; reason: string }>
  /** The last value to be kept. Its change is undefined if it was refused. */
  keeping: { rowId: string; change: Promise<CellChange | undefined> } | undefined
}>(() => ({ selected: undefined, editing: undefined, rejected: {}, keeping: undefined }))
