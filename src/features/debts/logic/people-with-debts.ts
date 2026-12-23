import type { Balance } from './balance-words'

export interface PersonWithDebts {
  id: string
  name: string
  balances: Balance[]
}

const collator = new Intl.Collator('tk', { sensitivity: 'accent' })

export function peopleWithDebts(
  rows: (Balance & { personId: string; name: string })[],
): PersonWithDebts[] {
  const people = new Map<string, PersonWithDebts>()
  for (const { personId, name, currency, debt } of rows) {
    const person = people.get(personId) ?? { id: personId, name, balances: [] }
    person.balances.push({ currency, debt })
    people.set(personId, person)
  }
  return [...people.values()].toSorted((a, b) => collator.compare(a.name, b.name))
}
