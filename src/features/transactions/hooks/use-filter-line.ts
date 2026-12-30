import { useState } from 'react'
import { filterParams, readFilters, type FilterParams } from '../logic/filter-params'
import { knownFilters, type Filter, type FilterLists, type LimitField } from '../logic/filters'
import { withTypedText } from '../logic/search-line'

interface FilterLineOptions {
  /** The search params of the page. Those that are no filter are ignored. */
  params: Record<string, unknown>
  /** Puts the filters in the address of the page, in place of all that were there. */
  apply: (filters: FilterParams) => Promise<void>
  lists: FilterLists
  /** A name is looked up in its list, so before this the filters are all as given. */
  areListsRead: boolean
  /** The page takes no filters of these fields. */
  leftOut?: LimitField[]
}

/**
 * The filter line of a page other than Transactions, whose own line is also reached by commands and
 * so keeps its state in a store. `line` is for `FilterLine`, and `applied` has the typed text too.
 */
export function useFilterLine({ params, apply, lists, areListsRead, leftOut }: FilterLineOptions) {
  const [draft, setDraft] = useState('')
  // Edited filters, until the address has them. The router takes a moment.
  const [pending, setPending] = useState<Filter[]>()
  const given = pending ?? readFilters(params, leftOut)
  const filters = areListsRead ? knownFilters(given, lists) : given

  async function applyEdit(next: Filter[], left: string) {
    setPending(next)
    setDraft(left)
    await apply(filterParams(next))
    setPending((latest) => (latest === next ? undefined : latest))
  }
  const edit = (next: Filter[], left = '') => void applyEdit(next, left)

  return {
    line: { filters, lists, areListsRead, leftOut, draft, setDraft, edit, clear: () => edit([]) },
    applied: withTypedText(filters, draft, lists, leftOut),
  }
}
