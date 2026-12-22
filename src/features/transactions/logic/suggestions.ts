import { oneWord } from '@/shared/names/one-word'
import { unitText } from './quantity-text'
import type { Product } from './quick-line'

export interface Suggestion {
  name: string
  /** The list the name is made in, for "Create …". */
  create?: CreatableList | 'product'
  /** The heading it stands under. Only the bare text has several. */
  group?: 'Products' | 'Items' | 'Create'
  /** The item of a product. */
  of?: string
  /** The usual unit and size of a product, or the unit last used with an item. */
  usual?: string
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

/** How well a name matches the typed text, best first. */
function rank(name: string, typed: string) {
  const lower = name.toLowerCase()
  const wanted = typed.trim().toLowerCase()
  if (lower === wanted) {
    return 0
  }
  return lower.startsWith(wanted) ? 1 : 2
}

const matching = <T extends { name: string }>(list: T[], typed: string) =>
  list
    .filter(({ name }) => name.toLowerCase().includes(typed.trim().toLowerCase()))
    .toSorted((a, b) => rank(a.name, typed) - rank(b.name, typed))
    .slice(0, shown)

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
  const found = matching(only ?? sources[list], typed).map(({ name }): Suggestion => ({ name }))
  if (typed && !only && isCreatable(list) && found.every(({ name }) => rank(name, typed) > 0)) {
    found.push({ name: typed, create: list })
  }
  return found
}

interface BareTextLists {
  items: { id: string; name: string }[]
  products: Product[]
  units: { id: string; name: string }[]
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
}

/** For the bare text of the quick line, which finds items and products together. */
export function bareTextSuggestions(
  text: string,
  { items, products, units, lastUnits }: BareTextLists,
): Suggestion[] {
  const typed = text.trim()
  if (!typed) {
    return []
  }
  const found = [
    ...matching(products, typed).map((product) => ({
      group: 'Products' as const,
      name: product.name,
      of: items.find(({ id }) => id === product.itemId)?.name,
      usual: unitText(product, units),
    })),
    ...matching(items, typed).map((item) => ({
      group: 'Items' as const,
      name: item.name,
      usual: units.find(({ id }) => id === lastUnits[item.id])?.name,
    })),
  ]
  return found.some(({ name }) => rank(name, typed) === 0)
    ? found
    : [
        ...found,
        { group: 'Create', name: typed, create: 'item' },
        { group: 'Create', name: typed, create: 'product' },
      ]
}

export const takenText = (list: ListName, name: string) => (list === 'item' ? name : oneWord(name))

/**
 * What Enter would take: the best match for the typed text, in whichever group it is. `moved` is where the arrows put it. Without arrows "Create …" is never
 * chosen, so a typo does not become an item.
 */
export function highlighted(suggestions: Suggestion[], moved?: number, typed = '') {
  if (moved !== undefined) {
    return Math.min(moved, suggestions.length - 1)
  }
  const ranks = suggestions.map(({ name, create }) => (create ? Infinity : rank(name, typed)))
  const best = Math.min(...ranks)
  return best === Infinity ? undefined : ranks.indexOf(best)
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

/** The arrows move the choice. Tab takes it, or the first "Create …" on purpose, which Enter never does. */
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
    return { kind: 'take', suggestion: suggestions[highlight ?? 0]! }
  }
  return undefined
}
