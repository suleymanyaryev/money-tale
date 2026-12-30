import { useList } from '../stores/list'
import { useListCovered } from './use-list-covered'

/** The month browsed to, or that of what is being added. */
export function useListMonth(enteringDate: string) {
  const listCovered = useListCovered()
  const browsed = useList((state) => state.month)
  const left = useList((state) => state.placeBeforeScan?.month)
  // Behind a photo the list keeps its month, so that its rows are read when it comes back.
  return (listCovered ? left : undefined) ?? browsed ?? enteringDate.slice(0, 7)
}
