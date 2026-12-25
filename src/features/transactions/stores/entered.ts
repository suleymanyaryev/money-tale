import { create } from 'zustand'
import type { EmptyRow } from '../logic/grid-rows'

/**
 * The ids of the transactions entered in the add pane since the app started, in entering order.
 * A transfer is here as its out half. An empty row has an id here too, and its fields in `empty`, until it is saved under a new id.
 * The lines of a receipt are not here: the grid reads them from the database.
 */
export const useEntered = create<{
  ids: string[]
  empty: Record<string, EmptyRow>
  /** The new ids of empty rows that were saved and swapped, by the old ones, which an edit under way may still hold. */
  swapped: Record<string, string>
  /** The receipts closed since the last clear, in closing order. */
  receipts: string[]
  /** The receipt line just entered, for the list to show. */
  newLine: string | undefined
  /** Rows were added or changed in the add pane since it was last left. */
  rowsEntered: boolean
}>(() => ({
  ids: [],
  empty: {},
  swapped: {},
  receipts: [],
  newLine: undefined,
  rowsEntered: false,
}))
