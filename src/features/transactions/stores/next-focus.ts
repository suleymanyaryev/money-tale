import { create } from 'zustand'

/**
 * The part of the add pane that takes the keyboard once it is drawn: the slip of a receipt just
 * started, or the top row that comes back when one closes. Neither is there yet when the key is pressed.
 */
export const useNextFocus = create<{ part: 'slip' | 'top-row' | undefined }>(() => ({
  part: undefined,
}))
