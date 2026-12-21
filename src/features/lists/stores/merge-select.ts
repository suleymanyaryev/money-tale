import { create } from 'zustand'

interface MergeSelect {
  /** The entry whose "Merge into" select is open. */
  entryId: string | undefined
  /** Raised each time the select is asked for, so that it takes the focus again. */
  focusRequest: number
}

export const useMergeSelect = create<MergeSelect>(() => ({
  entryId: undefined,
  focusRequest: 0,
}))
