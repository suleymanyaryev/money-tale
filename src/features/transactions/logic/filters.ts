import { toldApart, type PlacedCategory } from './told-apart'

export type NamedField = 'category' | 'item' | 'person' | 'tag' | 'event' | 'shop' | 'wallet'
/** Each holds one value. */
export type LimitField = 'from' | 'to' | 'min' | 'max' | 'period'

export interface Filter {
  field: 'text' | 'finish' | NamedField | LimitField
  /** As typed, the id of what is named, or 'yes' for "to finish". */
  value: string
}

export const toFinishFilter: Filter = { field: 'finish', value: 'yes' }

/** What the filters of each field can name. */
export type FilterLists = Record<NamedField, { id: string; name: string }[]> & {
  category: PlacedCategory[]
}

/** Two categories may share a name, which is offered once. */
export const namesOf = (list: { name: string }[]) =>
  [...new Set(list.map(({ name }) => name))].map((name) => ({ name }))

export const filterMarkers: { field: NamedField; marker: string }[] = [
  { field: 'category', marker: '/' },
  { field: 'person', marker: '@' },
  { field: 'tag', marker: '#' },
  { field: 'event', marker: '^' },
  { field: 'wallet', marker: '$' },
  { field: 'item', marker: 'item:' },
  { field: 'shop', marker: 'shop:' },
]

export const limitMarkers: Record<LimitField, string> = {
  from: 'from:',
  to: 'to:',
  min: '>',
  max: '<',
  period: 'period:',
}

export const isLimit = (field: string): field is LimitField => Object.hasOwn(limitMarkers, field)

const isSameFilter = (a: Filter, b: Filter) => a.field === b.field && a.value === b.value

/** The same value is held once, and a new limit takes the place of the old one. */
export function addFilters(filters: Filter[], added: Filter[]) {
  const all = [...filters]
  for (const filter of added) {
    const at = all.findIndex((one) =>
      isLimit(filter.field) ? one.field === filter.field : isSameFilter(one, filter),
    )
    all[at === -1 ? all.length : at] = filter
  }
  return all
}

/** What a filter is added to. A search that starts from none starts in the wallet shown. */
export const baseFilters = (filters: Filter[], isSearching: boolean, shownWalletId?: string) =>
  isSearching || !shownWalletId ? filters : [{ field: 'wallet' as const, value: shownWalletId }]

export const removeFilter = (filters: Filter[], removed: Filter) =>
  filters.filter((filter) => !isSameFilter(filter, removed))

/** Without those whose name was deleted or merged away. */
export const knownFilters = (filters: Filter[], lists: FilterLists) =>
  filters.filter(
    ({ field, value }) =>
      field === 'text' ||
      field === 'finish' ||
      isLimit(field) ||
      lists[field].some(({ id }) => id === value),
  )

/** The wallet all matches are of, when exactly one is filtered. */
export function filteredWallet(filters: Filter[]) {
  const wallets = filters.filter(({ field }) => field === 'wallet')
  return wallets.length === 1 ? wallets[0]?.value : undefined
}

/** The name of a filter's value. The word typed for it names every category that shares the name. */
export function valueName(field: NamedField, id: string, lists: FilterLists) {
  const names = field === 'category' ? toldApart(lists.category, lists.category) : lists[field]
  return names.find((one) => one.id === id)?.name
}

export function filterText({ field, value }: Filter, lists: FilterLists) {
  if (field === 'text') {
    return `“${value}”`
  }
  if (field === 'finish') {
    return 'to finish'
  }
  if (isLimit(field)) {
    return `${limitMarkers[field]}${value}`
  }
  const { marker } = filterMarkers.find((one) => one.field === field)!
  return `${marker}${valueName(field, value, lists)}`
}
