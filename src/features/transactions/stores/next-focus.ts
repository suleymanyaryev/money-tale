import { create } from 'zustand'

/**
 * The part of the add pane that takes the keyboard once it is drawn: the slip of a receipt just
 * started, or the cards that come back when one closes. Neither is there yet when the key is pressed.
 */
export const useNextFocus = create<{ part: 'slip' | 'cards' | undefined }>(() => ({
  part: undefined,
}))
