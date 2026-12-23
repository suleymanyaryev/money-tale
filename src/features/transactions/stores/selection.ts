import { create } from 'zustand'

/** The transactions selected in the list, to delete or change together. */
export const useSelection = create<{
  /** Every listed part of a transfer has its own. */
  ids: string[]
  /** Select all was asked for, and waits until the list has what it is of. */
  allAsked: boolean
}>(() => ({ ids: [], allAsked: false }))
