import { addFilters, filterMarkers, type Filter } from './filters'

/** The filters as the search params of the Transactions page. */
type FilterParams = Partial<Record<Filter['field'], string[]>>

const fields = new Set<string>(['text', 'finish', ...filterMarkers.map(({ field }) => field)])
const isField = (name: string): name is Filter['field'] => fields.has(name)

/** Drops what is no filter. A number is a text such as 50, which the router reads as one. */
export function readFilters(params: Record<string, unknown>): Filter[] {
  const read = Object.entries(params).flatMap(([field, values]) =>
    isField(field)
      ? [values]
          .flat()
          .filter((value) => typeof value === 'string' || typeof value === 'number')
          .map((value) => ({ field, value: String(value).trim() }))
          .filter(({ value }) => (field === 'finish' ? value === 'yes' : value !== ''))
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
