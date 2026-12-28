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

const markedText = (marker: string, ids: string[], list: Named[]) =>
  ids
    .flatMap((wanted) => list.find(({ id }) => id === wanted) ?? [])
    .map(({ name }) => `${marker}${oneWord(name)}`)
    .join(' ')

export const peopleText = (personIds: string[], people: Named[]) =>
  markedText('@', personIds, people)

export const tagsText = (tagIds: string[], tags: Named[]) => markedText('#', tagIds, tags)

export const eventText = (eventId: string | null, events: Named[]) =>
  markedText('^', eventId ? [eventId] : [], events)

export const shopText = (shopId: string | null, shops: Named[]) =>
  markedText('shop:', shopId ? [shopId] : [], shops)
