import { builtInCategories, debtCategory } from '@/shared/category/built-in-categories'
import { oneWord } from '@/shared/names/one-word'
import { unitText, type Unit } from '@/shared/quantity/quantity'
import { matching, rank, type Suggestion } from '@/shared/suggestions/suggestions'
import type { Named } from '@/shared/names/named'
import { untypedCategories } from './category-by-name'
import type { LastUsed } from './filled-by-name'
import type { Product } from './read-pieces'

interface Lists {
  items: { name: string }[]
  /** The active ones. */
  categories: { id?: string; name: string; path?: string }[]
  /** Set where a debt can be typed: in a quick line with no receipt open. */
  offersDebt?: boolean
  /** The active ones. */
  wallets: { name: string }[]
  people: { name: string }[]
  tags: { name: string }[]
  events: { name: string }[]
  shops: { name: string }[]
  units: { name: string }[]
}

export type CreatableList = Exclude<NonNullable<Suggestion['create']>, 'product'>

export type ListName = CreatableList | 'category' | 'wallet'

const creatable = new Set<ListName>(['item', 'person', 'tag', 'event', 'shop', 'unit'])

const untypedNames = new Set(
  builtInCategories.filter(({ id }) => untypedCategories[id]).map(({ name }) => name.toLowerCase()),
)

const isCreatable = (list: ListName): list is CreatableList => creatable.has(list)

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
    // By name, as one the user gave this name earlier cannot be typed either.
    category: lists.categories.filter(
      ({ name }) =>
        !untypedNames.has(name.toLowerCase()) ||
        (lists.offersDebt && name.toLowerCase() === debtCategory.name.toLowerCase()),
    ),
    wallet: lists.wallets,
    person: lists.people,
    event: lists.events,
    shop: lists.shops,
    tag: lists.tags,
    unit: lists.units,
  }
  const found = matching<{ id?: string; name: string; path?: string }>(
    only ?? sources[list],
    typed,
  ).map(({ id, name, path }): Suggestion =>
    // A category whose name others share shows what its path adds to the name.
    path === undefined
      ? { name }
      : { id, name, of: path.slice(0, -name.length - 1), written: path },
  )
  if (typed && !only && isCreatable(list) && found.every(({ name }) => rank(name, typed) > 0)) {
    found.push({ name: typed, create: list })
  }
  return found
}

interface ItemAndProductLists extends Pick<LastUsed, 'lastUnits'> {
  items: Named[]
  products: Product[]
  units: Unit[]
}

export function itemAndProductSuggestions(
  text: string,
  { items, products, units, lastUnits }: ItemAndProductLists,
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
