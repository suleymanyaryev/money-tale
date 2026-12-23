import { useEffect } from 'react'
import { addFilters, type Filter, type FilterLists } from '../logic/filters'
import { readSearchLine, withoutText } from '../logic/search-line'
import { useSearchLine } from '../stores/search-line'
import { useFilters } from './use-filters'
import { useMatches } from './use-matches'

/** The search of the open page. */
export function useTransactionSearch(lists: FilterLists) {
  const { filters, edit } = useFilters(lists)
  const draft = useSearchLine((state) => state.draft)
  // Text applies while it is typed.
  const { text } = readSearchLine(draft, lists, false)
  const applied: Filter[] = text ? addFilters(filters, [{ field: 'text', value: text }]) : filters
  const matches = useMatches(applied)
  useEffect(() => {
    useSearchLine.setState({ applied })
    return () => useSearchLine.setState({ applied: [] })
  }, [applied])
  /** For the form, which has the typed text among its filters. */
  const editApplied = (next: Filter[]) => edit(next, withoutText(draft, lists))

  return { filters, edit, applied, editApplied, matches }
}
