import { compareNames } from '@/shared/names/compare-names'
import { oneWord } from '@/shared/names/one-word'
import type { Named } from '@/shared/names/named'
import type { Product } from './read-pieces'

/** The lists that `@`, `#`, `^` and `shop:` name, always in this order, and the units and products. */
export interface MarkerNames {
  people: Named[]
  tags: Named[]
  events: Named[]
  shops: Named[]
  units: Named[]
  products: Product[]
}

/** People and tags are in the order of their names, as their lists are: the ids come in an order that is not the Turkmen one. */
const markedText = (marker: string, ids: string[], list: Named[]) =>
  ids
    .flatMap((wanted) => list.find(({ id }) => id === wanted) ?? [])
    .toSorted((a, b) => compareNames(a.name, b.name))
    .map(({ name }) => `${marker}${oneWord(name)}`)
    .join(' ')

export const peopleText = (personIds: string[], people: Named[]) =>
  markedText('@', personIds, people)

export const tagsText = (tagIds: string[], tags: Named[]) => markedText('#', tagIds, tags)

export const eventText = (eventId: string | null, events: Named[]) =>
  markedText('^', eventId ? [eventId] : [], events)

export const shopText = (shopId: string | null, shops: Named[]) =>
  markedText('shop:', shopId ? [shopId] : [], shops)
