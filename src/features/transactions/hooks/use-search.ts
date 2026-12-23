import { useEffect } from 'react'
import { addFilters, type Filter, type FilterLists } from '../logic/filters'
import { readSearchLine, withoutText } from '../logic/search-line'
import { useSearchLine } from '../stores/search-line'
import { useFilters } from './use-filters'
import { useMatches } from './use-matches'

/** The search of the open page. Its lists are undefined until they are read. */
export function useSearch(names: {
  [Field in keyof FilterLists]: FilterLists[Field] | undefined
}) {
  const lists: FilterLists = {
    category: names.category ?? [],
    item: names.item ?? [],
    person: names.person ?? [],
    tag: names.tag ?? [],
    event: names.event ?? [],
    shop: names.shop ?? [],
    wallet: names.wallet ?? [],
  }
  const { filters, edit } = useFilters(lists)
  const draft = useSearchLine((state) => state.draft)
  // Text applies while it is typed.
  const { text } = readSearchLine(draft, lists, false)
  const applied: Filter[] = text ? addFilters(filters, [{ field: 'text', value: text }]) : filters
  const matches = useMatches(applied)
  const isOn = matches !== undefined
  useEffect(() => {
    useSearchLine.setState({ isOn })
    return () => useSearchLine.setState({ isOn: false })
  }, [isOn])
  /** For the form, which has the typed text among its filters. */
  const editApplied = (next: Filter[]) => edit(next, withoutText(draft, lists))

  return { lists, filters, edit, applied, editApplied, matches }
}
