import { useEffect } from 'react'
import { addFilters, startingFilters, type Filter, type FilterLists } from '../logic/filters'
import { readSearchLine, withoutText } from '../logic/search-line'
import { useSearchLine } from '../stores/search-line'
import { forgetStartedSearch, isInSearch } from '../utils/open-search'
import { useFilters } from './use-filters'
import { useMatches } from './use-matches'

/** The search of the open page. It is not asked before `areListsRead`. */
export function useTransactionSearch(
  lists: FilterLists,
  shownWalletId: string | undefined,
  areListsRead: boolean,
) {
  const { filters, edit } = useFilters(lists, areListsRead)
  const draft = useSearchLine((state) => state.draft)
  // Text applies while it is typed.
  const { text } = readSearchLine(draft, lists, false)
  const applied: Filter[] = text ? addFilters(filters, [{ field: 'text', value: text }]) : filters
  const started = useSearchLine((state) => state.started)
  const starting = started ? [] : startingFilters(shownWalletId)
  const matches = useMatches(applied, areListsRead)
  useEffect(() => {
    useSearchLine.setState((state) => ({
      applied,
      // A field being retyped leaves no filters for a moment, and the search stays on.
      started: applied.length > 0 || (state.started && isInSearch(document.activeElement)),
    }))
    return () => useSearchLine.setState({ applied: [] })
  }, [applied])
  /** For the form, which has the typed text among its filters. */
  const editApplied = (next: Filter[]) =>
    edit(next.length > 0 ? addFilters(starting, next) : [], withoutText(draft, lists))

  const clear = () => {
    void edit([])
    forgetStartedSearch()
  }

  return { filters, starting, edit, applied, editApplied, clear, matches }
}
