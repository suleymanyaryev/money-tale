import { oneWord } from './quick-line'

export const peopleText = (personIds: string[], people: { id: string; name: string }[]) =>
  personIds
    .flatMap((personId) => people.find(({ id }) => id === personId) ?? [])
    .map(({ name }) => `@${oneWord(name)}`)
    .join(' ')

export const tagsText = (tagIds: string[], tags: { id: string; name: string }[]) =>
  tagIds
    .flatMap((tagId) => tags.find(({ id }) => id === tagId) ?? [])
    .map(({ name }) => `#${oneWord(name)}`)
    .join(' ')
