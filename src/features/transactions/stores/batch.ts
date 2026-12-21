import { create } from 'zustand'
import type { EmptyRow } from '../logic/grid-rows'

/**
 * The ids of the transactions entered in the add pane since the app started, in entering order.
 * An empty row has an id here too, and its fields in `empty`, until it is saved under a new id.
 */
export const useBatch = create<{ ids: string[]; empty: Record<string, EmptyRow> }>(() => ({
  ids: [],
  empty: {},
}))
