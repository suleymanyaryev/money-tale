import { create } from 'zustand'
import type { EmptyRow } from '../logic/grid-rows'

/**
 * The ids of the transactions entered in the add pane since the app started, in entering order.
 * A transfer is here as its out half. An empty row has an id here too, and its fields in `empty`, until it is saved under a new id.
 * The lines of a receipt are not here: the grid reads them from the database.
 */
export const useBatch = create<{
  ids: string[]
  empty: Record<string, EmptyRow>
  /** The receipts closed in this batch, in closing order. */
  receipts: string[]
  /** The receipt line just entered, for the list to show. */
  newLine: string | undefined
}>(() => ({ ids: [], empty: {}, receipts: [], newLine: undefined }))
