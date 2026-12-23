import { useEffect } from 'react'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { addFilters, type FilterLists } from '../logic/filters'
import { readSearchLine } from '../logic/search-line'
import { useSearchLine } from '../stores/search-line'
import { focusList } from '../utils/focus-list'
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
  const toList = useSearchLine((state) => state.toList)
  const draft = useSearchLine((state) => state.draft)
  // Text applies while it is typed.
  const { text } = readSearchLine(draft, lists, false)
  const { matches, isSettled } = useMatches(
    text ? addFilters(filters, [{ field: 'text', value: text }]) : filters,
  )

  useEffect(() => {
    if (!toList || !isSettled) {
      return
    }
    useSearchLine.setState({ toList: false })
    if (usePaneStore.getState().activeNumber === 1) {
      focusList()
    }
  }, [toList, isSettled])

  return { lists, filters, edit, matches }
}
