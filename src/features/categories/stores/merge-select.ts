import { create } from 'zustand'

interface MergeSelect {
  /** The category whose "Merge into" select is open. */
  categoryId: string | undefined
  /** Raised each time the select is asked for, so that it takes the focus again. */
  focusRequest: number
}

export const useMergeSelect = create<MergeSelect>(() => ({
  categoryId: undefined,
  focusRequest: 0,
}))
