import {
  addFilters,
  filterMarkers,
  isLimit,
  limitMarkers,
  type Filter,
  type LimitField,
} from './filters'
import { readLimit } from './limits'

export type FilterParams = Partial<Record<Filter['field'], string[]>>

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

/** Drops what is no filter, and the fields that the page leaves out. A number is a text such as 50, which the router reads as one. */
export function readFilters(params: Record<string, unknown>, leftOut: LimitField[] = []): Filter[] {
  const read = Object.entries(params).flatMap(([field, values]) =>
    isField(field)
      ? [values]
          .flat()
          .filter((value) => typeof value === 'string' || typeof value === 'number')
          .map((value) => ({ field, value: String(value).trim() }))
          .filter(({ field, value }) => isReadable(field, value))
      : [],
  )
  return addFilters(
    [],
    read.filter(({ field }) => !(isLimit(field) && leftOut.includes(field))),
  )
}

export const readSearch = (params: Record<string, unknown>, leftOut?: LimitField[]) =>
  filterParams(readFilters(params, leftOut))

export function filterParams(filters: Filter[]) {
  const params: FilterParams = {}
  for (const { field, value } of filters) {
    params[field] = [...(params[field] ?? []), value]
  }
  return params
}
