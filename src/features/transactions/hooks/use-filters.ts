import { useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'
import { filterParams, readFilters } from '../logic/filter-params'
import { knownFilters, type Filter, type FilterLists } from '../logic/filters'
import { useSearchLine } from '../stores/search-line'

/** The filters of the open page. An edit takes the place of the history entry. */
export function useFilters(lists: FilterLists) {
  const params = useSearch({ from: '/' })
  const navigate = useNavigate()
  const pending = useSearchLine((state) => state.pending)
  // What was typed and not entered goes with the page.
  useEffect(() => () => useSearchLine.setState({ draft: '' }), [])

  async function edit(filters: Filter[], draft = '') {
    useSearchLine.setState({ pending: filters, draft })
    await navigate({ to: '/', search: filterParams(filters), replace: true })
    if (useSearchLine.getState().pending === filters) {
      useSearchLine.setState({ pending: undefined })
    }
  }

  return { filters: knownFilters(pending ?? readFilters(params), lists), edit }
}
