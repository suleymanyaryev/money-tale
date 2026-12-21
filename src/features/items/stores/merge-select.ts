import { create } from 'zustand'

interface MergeSelect {
  /** The item whose "Merge into" select is open. */
  itemId: string | undefined
  /** Raised each time the select is asked for, so that it takes the focus again. */
  focusRequest: number
}

export const useMergeSelect = create<MergeSelect>(() => ({
  itemId: undefined,
  focusRequest: 0,
}))
