import { create } from 'zustand'

/** The transactions selected in the list, to delete or change together. */
export const useSelection = create<{
  /** Of listed rows only, as what does not show must not be deleted. Every listed part of a transfer has its own. */
  ids: string[]
  /** Those an undo puts back in the list, which is about to show them. They are selected once it does. */
  awaited: string[]
  /** On from the first selected one, or from Select on a phone, until it is left. A phone shows it also with none selected. */
  selecting: boolean
  /** The stop of the row that was clicked, toggled or current last. Shift and a click select from it. */
  lastStop: string | undefined
  /** Select all was asked for, and waits until the list has what it is of. */
  allAsked: boolean
  /** The keyboard was asked into the change form, which may not be drawn yet. */
  changeAsked: boolean
  /** Another one for each list shown, as a selection is of one list. */
  listNumber: number
}>(() => ({
  ids: [],
  awaited: [],
  selecting: false,
  lastStop: undefined,
  allAsked: false,
  changeAsked: false,
  listNumber: 0,
}))
