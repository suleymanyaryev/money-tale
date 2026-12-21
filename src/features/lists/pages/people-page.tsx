import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { latestTransactionsOfPersonQuery, peopleUsesQuery, savePerson } from '@/db/people'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { EntryList } from '../components/entry-list'
import { EntryPane } from '../components/entry-pane'
import { sortEntries } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { deleteWithUndo, mergeWithUndo } from '../utils/person-actions'

/**
 * Both sections sit in the grid of `ListsPage`, which draws the title and the tabs above the list.
 */
export function PeoplePage() {
  const people = useLiveQuery(peopleUsesQuery)
  const chosenId = useChosenEntry((state) => state.chosen)
  const latest = useLiveQuery(latestTransactionsOfPersonQuery(chosenId ?? ''))
  // Changing tab leaves this page, and the next tab starts with nothing chosen.
  useEffect(() => () => useChosenEntry.setState({ chosen: undefined }), [])
  if (!people) {
    return null
  }

  const shown = sortEntries(people)
  // A person deleted in another tab is no longer chosen.
  const person = shown.find(({ id }) => id === chosenId)

  return (
    <>
      <section
        aria-label="People"
        className={cn(
          'row-start-2 overflow-auto border-edge bg-sunk lg:col-start-1 px-3.5 pb-3.5 lg:block lg:border-r',
          person && 'hidden',
        )}
      >
        {shown.length === 0 ? (
          <div className="rounded-xl border border-edge bg-surface px-4 py-10 text-center">
            <p className="font-semibold">No people yet</p>
            <p className="mt-1 text-muted">
              People are made while you type a line in Transactions.
            </p>
          </div>
        ) : (
          <EntryList entries={shown} marker="@" />
        )}
        <p className="mt-3 text-xs text-muted">
          Shown as you type them. New ones come from the quick line.
        </p>
      </section>

      <section
        aria-label="Person"
        className={cn(
          'row-start-2 overflow-auto p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:p-8',
          !person && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {person ? (
          <>
            <Button
              className="mb-4 lg:hidden"
              onClick={() => useChosenEntry.setState({ chosen: undefined })}
            >
              <ArrowLeft size={14} aria-hidden /> People
            </Button>
            <EntryPane
              key={person.id}
              entry={person}
              entries={people}
              noun="person"
              latest={latest ?? []}
              onSave={({ name }) => savePerson({ id: person.id, name })}
              onMerge={(keepId) =>
                void mergeWithUndo(person.id, keepId, people.find(({ id }) => id === keepId)!.name)
              }
              onDelete={() => void deleteWithUndo(person.id)}
            />
          </>
        ) : (
          'Choose a person.'
        )}
      </section>
    </>
  )
}
