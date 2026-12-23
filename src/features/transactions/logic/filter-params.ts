import { addFilters, filterMarkers, isLimit, limitMarkers, type Filter } from './filters'
import { readLimit } from './limits'

/** The filters as the search params of the Transactions page. */
type FilterParams = Partial<Record<Filter['field'], string[]>>

const fields = new Set<string>([
  'text',
  'finish',
  ...filterMarkers.map(({ field }) => field),
  ...Object.keys(limitMarkers),
])
const isField = (name: string): name is Filter['field'] => fields.has(name)

function isReadable(field: Filter['field'], value: string) {
  if (field === 'finish') {
    return value === 'yes'
  }
  return isLimit(field) ? 'value' in readLimit(field, value) : value !== ''
}

/** Drops what is no filter. A number is a text such as 50, which the router reads as one. */
export function readFilters(params: Record<string, unknown>): Filter[] {
  const read = Object.entries(params).flatMap(([field, values]) =>
    isField(field)
      ? [values]
          .flat()
          .filter((value) => typeof value === 'string' || typeof value === 'number')
          .map((value) => ({ field, value: String(value).trim() }))
          .filter(({ field, value }) => isReadable(field, value))
      : [],
  )
  return addFilters([], read)
}

/** What the route keeps of the search params. */
export const readSearch = (params: Record<string, unknown>) => filterParams(readFilters(params))

export function filterParams(filters: Filter[]) {
  const params: FilterParams = {}
  for (const { field, value } of filters) {
    params[field] = [...(params[field] ?? []), value]
  }
  return params
}
