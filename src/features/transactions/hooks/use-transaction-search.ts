import { useEffect } from 'react'
import { addFilters, baseFilters, type Filter, type FilterLists } from '../logic/filters'
import { readSearchLine, withoutText } from '../logic/search-line'
import { useSearchLine } from '../stores/search-line'
import { isInSearch } from '../utils/open-search'
import { useFilters } from './use-filters'
import { useMatches } from './use-matches'

/** The search of the open page. */
export function useTransactionSearch(lists: FilterLists, shownWalletId: string | undefined) {
  const { filters, edit } = useFilters(lists)
  const draft = useSearchLine((state) => state.draft)
  // Text applies while it is typed.
  const { text } = readSearchLine(draft, lists, false)
  const applied: Filter[] = text ? addFilters(filters, [{ field: 'text', value: text }]) : filters
  const started = useSearchLine((state) => state.started)
  const base = baseFilters(filters, started, shownWalletId)
  const matches = useMatches(applied)
  useEffect(() => {
    useSearchLine.setState((state) => ({
      applied,
      // A field being retyped leaves no filters for a moment, and the search stays on.
      started: applied.length > 0 || (state.started && isInSearch(document.activeElement)),
    }))
    return () => useSearchLine.setState({ applied: [] })
  }, [applied])
  /** For the form, which has the typed text among its filters. */
  const editApplied = (next: Filter[]) => {
    const starts = !started && next.length > 0
    return edit(starts ? addFilters(base, next) : next, withoutText(draft, lists))
  }

  const clear = () => {
    void edit([])
    useSearchLine.setState({ started: false })
  }

  return { filters, base, edit, applied, editApplied, clear, matches }
}
