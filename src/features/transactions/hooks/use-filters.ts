import { useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'
import { readFilters } from '../logic/filter-params'
import { knownFilters, type Filter, type FilterLists } from '../logic/filters'
import { useSearchLine } from '../stores/search-line'
import { applyFilters } from '../utils/apply-filters'

/**
 * The filters of the open page. An edit takes the place of the history entry. A name is looked up in
 * its list, so before `areListsRead` they are all as given.
 */
export function useFilters(lists: FilterLists, areListsRead: boolean) {
  const params = useSearch({ from: '/' })
  const navigate = useNavigate()
  const pending = useSearchLine((state) => state.pending)
  // What was typed and not entered goes with the page.
  useEffect(() => () => useSearchLine.setState({ draft: '' }), [])

  const edit = (filters: Filter[], draft = '') =>
    applyFilters(navigate, filters, { draft, replace: true })

  const given = pending ?? readFilters(params)

  return { filters: areListsRead ? knownFilters(given, lists) : given, edit }
}
