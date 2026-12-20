import { useMergeSelect } from '../stores/merge-select'

export const openMergeSelect = (categoryId: string) =>
  useMergeSelect.setState(({ focusRequest }) => ({ categoryId, focusRequest: focusRequest + 1 }))
