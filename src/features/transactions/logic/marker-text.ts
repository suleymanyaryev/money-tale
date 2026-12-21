import { oneWord } from './quick-line'

export const peopleText = (personIds: string[], people: { id: string; name: string }[]) =>
  personIds
    .flatMap((personId) => people.find(({ id }) => id === personId) ?? [])
    .map(({ name }) => `@${oneWord(name)}`)
    .join(' ')

export const eventText = (eventId: string | null, events: { id: string; name: string }[]) => {
  const event = events.find(({ id }) => id === eventId)
  return event ? `^${oneWord(event.name)}` : ''
}

export const shopText = (shopId: string | null, shops: { id: string; name: string }[]) => {
  const shop = shops.find(({ id }) => id === shopId)
  return shop ? `shop:${oneWord(shop.name)}` : ''
}

export const tagsText = (tagIds: string[], tags: { id: string; name: string }[]) =>
  tagIds
    .flatMap((tagId) => tags.find(({ id }) => id === tagId) ?? [])
    .map(({ name }) => `#${oneWord(name)}`)
    .join(' ')
