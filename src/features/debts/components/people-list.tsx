import type { KeyboardEvent } from 'react'
import { enterRow } from '@/shared/panes/list-panes'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'
import { PersonRow } from './person-row'

export function PeopleList({ people }: { people: PersonWithDebts[] }) {
  const chosenId = useChosenPerson((state) => state.chosen)
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = people.some(({ id }) => id === chosenId) ? chosenId : people[0]?.id

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = people[index]!
    if (event.key === 'Enter') {
      enterRow(event, chosenId === id, () => useChosenPerson.setState({ chosen: id }))
      return
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const next = people[index + step]
    if (!next) {
      return
    }
    useChosenPerson.setState({ chosen: next.id })
    document.querySelector<HTMLElement>(`#person-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {people.map((person, index) => (
        <PersonRow
          key={person.id}
          person={person}
          tabbable={person.id === tabbableId}
          onKeyDown={(event) => onKeyDown(event, index)}
        />
      ))}
    </ul>
  )
}
