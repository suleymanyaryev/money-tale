import { useMergeSelect } from '../stores/merge-select'

export const openMergeSelect = (itemId: string) =>
  useMergeSelect.setState(({ focusRequest }) => ({ itemId, focusRequest: focusRequest + 1 }))
