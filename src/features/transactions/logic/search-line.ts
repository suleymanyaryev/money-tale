import { oneWord } from '@/shared/names/one-word'
import { withArticle } from '@/shared/names/with-article'
import {
  addFilters,
  filterMarkers,
  isLimit,
  limitMarkers,
  toFinishFilter,
  type Filter,
  type FilterLists,
  type LimitField,
  type NamedField,
} from './filters'
import { readAmountRange, readLimit } from './limits'

export interface SearchLineReading {
  filters: Filter[]
  /** The bare words, which are one more text to find. */
  text: string
  unreadable: { word: string; reason: string }[]
  /** The line without the words that are filters now. */
  left: string
  /** The name being typed at the end, which the suggestions are for. */
  typing?: { field: NamedField; name: string }
}

type ReadWord = 'text' | { filters: Filter[] } | { reason: string }

/**
 * A word is read at the space after it. The last one is still being typed, unless the line is done.
 * The page has no filters of the fields in `leftOut`.
 */
export function readSearchLine(
  line: string,
  lists: FilterLists,
  isDone: boolean,
  leftOut: LimitField[] = [],
): SearchLineReading {
  const filters: Filter[] = []
  const text: string[] = []
  const unreadable: SearchLineReading['unreadable'] = []
  const left: string[] = []
  const words = line.split(' ')
  for (const [at, word] of words.entries()) {
    const read = word === '' ? undefined : readWord(word, lists, leftOut)
    if (read === 'text') {
      text.push(word)
    } else if (read && (isDone || at < words.length - 1)) {
      if ('filters' in read) {
        filters.push(...read.filters)
        continue
      }
      unreadable.push({ word, reason: read.reason })
    }
    left.push(word)
  }
  const typing = isDone ? undefined : typedName(words.at(-1)!)
  return {
    filters,
    text: text.join(' '),
    unreadable,
    left: filters.length > 0 ? left.join(' ').trimStart() : line,
    ...(typing && { typing }),
  }
}

/** Text applies while it is typed. */
export function withTypedText(
  filters: Filter[],
  line: string,
  lists: FilterLists,
  leftOut?: LimitField[],
) {
  const { text } = readSearchLine(line, lists, false, leftOut)
  return text ? addFilters(filters, [{ field: 'text', value: text }]) : filters
}

/** The words that the filters do not have yet, once those have the text. */
export const withoutText = (line: string, lists: FilterLists) =>
  line
    .split(' ')
    .filter((word) => word !== '' && readWord(word, lists) !== 'text')
    .join(' ')

/** Undefined for a word with no marker of a name. */
export function typedName(word: string) {
  const marked = filterMarkers.find(({ marker }) => word.startsWith(marker))
  return (
    marked && {
      field: marked.field,
      name: word.slice(marked.marker.length).replaceAll('_', ' '),
    }
  )
}

function readWord(word: string, lists: FilterLists, leftOut: LimitField[] = []): ReadWord {
  if (word === '?') {
    return { filters: [toFinishFilter] }
  }
  const typed = typedName(word)
  if (typed) {
    return readName(typed, lists)
  }
  const limit = Object.keys(limitMarkers)
    .filter(isLimit)
    .find((field) => !leftOut.includes(field) && word.startsWith(limitMarkers[field]))
  if (limit) {
    const read = readLimit(limit, word.slice(limitMarkers[limit].length))
    return 'value' in read ? { filters: [{ field: limit, value: read.value }] } : read
  }
  const range = readAmountRange(word)
  if (range) {
    return range
  }
  const unknownField = /^[a-z]+:/i.exec(word)?.[0]
  return unknownField ? { reason: `“${unknownField}” is not a filter.` } : 'text'
}

function readName(
  { field, name }: { field: NamedField; name: string },
  lists: FilterLists,
): ReadWord {
  if (!name) {
    const { marker } = filterMarkers.find((one) => one.field === field)!
    return { reason: `Type ${withArticle(field)} name after ${marker}.` }
  }
  // Two parents can each have a category of the same name, and nothing typed tells them apart.
  const named = lists[field].filter(
    (one) => oneWord(one.name).toLowerCase() === oneWord(name).toLowerCase(),
  )
  return named.length > 0
    ? { filters: named.map(({ id }) => ({ field, value: id })) }
    : { reason: `No ${field} “${name}”.` }
}

/** The line with a suggested name in place of the one being typed. */
export function withName(line: string, field: NamedField, name: string) {
  const { marker } = filterMarkers.find((one) => one.field === field)!
  return [...line.split(' ').slice(0, -1), `${marker}${oneWord(name)}`, ''].join(' ')
}
