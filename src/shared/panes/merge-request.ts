import { create } from 'zustand'

interface MergeRequest {
  /** The row that Merge was last asked for. */
  rowId: string | undefined
  /** Raised each time, so that "Merge into" opens, or takes the focus again when it is open. */
  requests: number
}

export const useMergeRequest = create<MergeRequest>(() => ({ rowId: undefined, requests: 0 }))

export const requestMerge = (rowId: string) =>
  useMergeRequest.setState(({ requests }) => ({ rowId, requests: requests + 1 }))
