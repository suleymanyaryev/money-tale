import { create } from 'zustand'

/** The id of the wallet shown in the pane, or "new" for the empty form. Nothing is shown while undefined. */
export const useChosenWallet = create<{ chosen: string | undefined }>(() => ({
  chosen: undefined,
}))
