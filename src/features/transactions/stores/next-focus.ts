import { create } from 'zustand'

export type FocusedPart = 'slip' | 'top-row' | 'failed-scan'

/**
 * The part of the add pane that takes the keyboard once it is drawn: the slip of a receipt just
 * started, the top row that comes back when one closes, or a scan that failed. None is there yet when
 * it is asked for.
 */
export const useNextFocus = create<{ part: FocusedPart | undefined }>(() => ({
  part: undefined,
}))
