import { create } from 'zustand'

/** The batch grid: which cell is selected or edited, and what could not be kept. */
export const useGrid = create<{
  selected: { rowId: string; col: number } | undefined
  /** The text the edited cell starts with. Undefined while no cell is edited. */
  editing: string | undefined
  /** What was typed and could not be read, by `rowId:field`. It stays in its cell. */
  rejected: Record<string, { text: string; reason: string }>
}>(() => ({ selected: undefined, editing: undefined, rejected: {} }))
