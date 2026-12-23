import { create } from 'zustand'

/** The id of the person shown in the pane. Nothing is shown while undefined. */
export const useChosenPerson = create<{ chosen: string | undefined }>(() => ({
  chosen: undefined,
}))
