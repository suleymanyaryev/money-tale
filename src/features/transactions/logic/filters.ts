export type NamedField = 'category' | 'item' | 'person' | 'tag' | 'event' | 'shop' | 'wallet'

export interface Filter {
  field: 'text' | 'finish' | NamedField
  /** The typed text, the id of what is named, or 'yes' for "to finish". */
  value: string
}

export const toFinishFilter: Filter = { field: 'finish', value: 'yes' }

/** What the filters of each field can name. */
export type FilterLists = Record<NamedField, { id: string; name: string }[]>

/** How each name is marked, in the search line and on a chip. */
export const filterMarkers: { field: NamedField; marker: string }[] = [
  { field: 'category', marker: '/' },
  { field: 'person', marker: '@' },
  { field: 'tag', marker: '#' },
  { field: 'event', marker: '^' },
  { field: 'wallet', marker: '$' },
  { field: 'item', marker: 'item:' },
  { field: 'shop', marker: 'shop:' },
]

const isSameFilter = (a: Filter, b: Filter) => a.field === b.field && a.value === b.value

/** The same value is held once. */
export const addFilters = (filters: Filter[], added: Filter[]) => {
  const all = [...filters, ...added]
  return all.filter((filter, at) => all.findIndex((one) => isSameFilter(one, filter)) === at)
}

export const removeFilter = (filters: Filter[], removed: Filter) =>
  filters.filter((filter) => !isSameFilter(filter, removed))

/** Without those whose name was deleted or merged away. */
export const knownFilters = (filters: Filter[], lists: FilterLists) =>
  filters.filter(
    ({ field, value }) =>
      field === 'text' || field === 'finish' || lists[field].some(({ id }) => id === value),
  )

export function filterText({ field, value }: Filter, lists: FilterLists) {
  if (field === 'text') {
    return `“${value}”`
  }
  if (field === 'finish') {
    return 'to finish'
  }
  const { marker } = filterMarkers.find((one) => one.field === field)!
  return `${marker}${lists[field].find(({ id }) => id === value)?.name}`
}
