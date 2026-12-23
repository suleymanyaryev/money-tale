import { addFilters, filterMarkers, type Filter } from './filters'

/** The filters as the search params of the Transactions page. */
export type FilterParams = Partial<Record<Filter['field'], string[]>>

const fields: string[] = ['text', ...filterMarkers.map(({ field }) => field)]
const isField = (name: string): name is Filter['field'] => fields.includes(name)

/** Drops what is no filter. A number is a text such as 50, which the router reads as one. */
export function readFilters(params: Record<string, unknown>): Filter[] {
  const read = Object.entries(params).flatMap(([field, values]) =>
    isField(field)
      ? [values]
          .flat()
          .filter((value) => typeof value === 'string' || typeof value === 'number')
          .map((value) => ({ field, value: String(value).trim() }))
          .filter(({ value }) => value !== '')
      : [],
  )
  return addFilters([], read)
}

export function filterParams(filters: Filter[]) {
  const params: FilterParams = {}
  for (const { field, value } of filters) {
    params[field] = [...(params[field] ?? []), value]
  }
  return params
}
