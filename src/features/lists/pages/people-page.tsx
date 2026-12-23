import { useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'
import { ListTab } from '../components/list-tab'
import { chooseEntry } from '../utils/choose-entry'
import { lists } from '../utils/lists'

export function PeoplePage() {
  const { person } = useSearch({ from: '/lists/people' })
  useEffect(() => {
    if (person) {
      chooseEntry(person)
    }
  }, [person])
  return <ListTab list={lists.people} />
}
