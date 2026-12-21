import { useMergeSelect } from '../stores/merge-select'

export const openMergeSelect = (entryId: string) =>
  useMergeSelect.setState(({ focusRequest }) => ({ entryId, focusRequest: focusRequest + 1 }))
