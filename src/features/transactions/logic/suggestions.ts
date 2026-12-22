import { oneWord } from '@/shared/names/one-word'

export interface Suggestion {
  name: string
  /** The list the name is made in, for "Create …". */
  create?: CreatableList
}

interface Lists {
  items: { name: string }[]
  /** The active ones. */
  categories: { name: string }[]
  /** The active ones. */
  wallets: { name: string }[]
  people: { name: string }[]
  tags: { name: string }[]
  events: { name: string }[]
  shops: { name: string }[]
  units: { name: string }[]
}

export type CreatableList = 'item' | 'person' | 'tag' | 'event' | 'shop' | 'unit'

export type ListName = CreatableList | 'category' | 'wallet'

const creatable = new Set<ListName>(['item', 'person', 'tag', 'event', 'shop', 'unit'])

const isCreatable = (list: ListName): list is CreatableList => creatable.has(list)

const shown = 6

/** `only` are the names to pick from when no other will do, so none is made either. */
export function suggestionsFor(
  list: ListName,
  text: string,
  lists: Lists,
  only?: { name: string }[],
): Suggestion[] {
  const typed = text.trim()
  if (!typed && list === 'item') {
    return []
  }
  const wanted = typed.toLowerCase()
  const sources = {
    item: lists.items,
    category: lists.categories,
    wallet: lists.wallets,
    person: lists.people,
    event: lists.events,
    shop: lists.shops,
    tag: lists.tags,
    unit: lists.units,
  }
  const rank = (name: string) => {
    const lower = name.toLowerCase()
    if (lower === wanted) {
      return 0
    }
    return lower.startsWith(wanted) ? 1 : 2
  }
  const found = (only ?? sources[list])
    .filter(({ name }) => name.toLowerCase().includes(wanted))
    .toSorted((a, b) => rank(a.name) - rank(b.name))
    .slice(0, shown)
    .map(({ name }): Suggestion => ({ name }))
  if (
    typed &&
    !only &&
    isCreatable(list) &&
    found.every(({ name }) => name.toLowerCase() !== wanted)
  ) {
    found.push({ name: typed, create: list })
  }
  return found
}

export const takenText = (list: ListName, name: string) => (list === 'item' ? name : oneWord(name))

/**
 * What Enter would take. `moved` is where the arrows put it. Without arrows "Create …" is never
 * chosen, so a typo does not become an item.
 */
export function highlighted(suggestions: Suggestion[], moved?: number) {
  if (moved !== undefined) {
    return Math.min(moved, suggestions.length - 1)
  }
  const first = suggestions.findIndex(({ create }) => !create)
  return first === -1 ? undefined : first
}

export function moveHighlight(
  count: number,
  from: number | undefined,
  key: 'ArrowUp' | 'ArrowDown',
) {
  if (from === undefined) {
    return key === 'ArrowDown' ? 0 : count - 1
  }
  return (from + (key === 'ArrowDown' ? 1 : -1) + count) % count
}

export type SuggestionKey = { kind: 'move'; to: number } | { kind: 'take'; suggestion: Suggestion }

/** The arrows move the choice. Tab takes it, and takes "Create …" on purpose, which Enter never does. */
export function suggestionKey(
  key: string,
  suggestions: Suggestion[],
  highlight: number | undefined,
): SuggestionKey | undefined {
  if (suggestions.length === 0) {
    return undefined
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    return { kind: 'move', to: moveHighlight(suggestions.length, highlight, key) }
  }
  if (key === 'Tab') {
    return { kind: 'take', suggestion: suggestions[highlight ?? suggestions.length - 1]! }
  }
  return undefined
}
