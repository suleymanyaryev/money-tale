import { create } from 'zustand'

/** The transactions selected in the list, to delete or change together. */
export const useSelection = create<{
  /** Every listed part of a transfer has its own. */
  ids: string[]
  /** Select all was asked for, and waits until the list has what it is of. */
  allAsked: boolean
  /** The keyboard was asked into the change form, which may not be drawn yet. */
  changeAsked: boolean
  /** Another one for each list shown, as a selection is of one list. */
  listNumber: number
}>(() => ({ ids: [], allAsked: false, changeAsked: false, listNumber: 0 }))
