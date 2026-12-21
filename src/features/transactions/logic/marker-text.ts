import { oneWord } from './quick-line'

export const peopleText = (personIds: string[], people: { id: string; name: string }[]) =>
  personIds
    .flatMap((personId) => people.find(({ id }) => id === personId) ?? [])
    .map(({ name }) => `@${oneWord(name)}`)
    .join(' ')
