import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { sortEntries } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { chooseEntry } from '../utils/choose-entry'
import type { List } from '../utils/lists'
import { EntryList } from './entry-list'
import { EntryPane } from './entry-pane'

interface ListTabProps {
  list: List
}

/**
 * Both sections sit in the grid of `ListsPage`, which draws the title and the tabs above the list.
 * Each tab page only says what its list is called and which database functions it uses.
 */
export function ListTab({ list }: ListTabProps) {
  const { title, noun, marker } = list
  const entries = useLiveQuery(list.usesQuery)
  const chosenId = useChosenEntry((state) => state.chosen)
  const latest = useLiveQuery(list.latestQuery(chosenId ?? ''))
  // Changing tab leaves this page, and the next tab starts with nothing chosen.
  useEffect(() => () => chooseEntry(undefined), [])
  if (!entries) {
    return null
  }

  const shown = sortEntries(entries)
  // An entry deleted in another tab is no longer chosen.
  const entry = shown.find(({ id }) => id === chosenId)

  return (
    <>
      <section
        aria-label={title}
        className={cn(
          'row-start-2 overflow-auto border-edge bg-sunk lg:col-start-1 px-3.5 pb-3.5 lg:block lg:border-r',
          entry && 'hidden',
        )}
      >
        {shown.length === 0 ? (
          <div className="rounded-xl border border-edge bg-surface px-4 py-10 text-center">
            <p className="font-semibold">No {title.toLowerCase()} yet</p>
            <p className="mt-1 text-muted">
              {title} are made while you type a line in Transactions.
            </p>
          </div>
        ) : (
          <EntryList entries={shown} marker={marker} />
        )}
        <p className="mt-3 text-xs text-muted">
          Shown as you type them. New ones come from the quick line.
        </p>
      </section>

      <section
        aria-label={noun.replace(/^./, (first) => first.toUpperCase())}
        className={cn(
          'row-start-2 overflow-auto p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:p-8',
          !entry && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {entry ? (
          <>
            <Button className="mb-4 lg:hidden" onClick={() => chooseEntry(undefined)}>
              <ArrowLeft size={14} aria-hidden /> {title}
            </Button>
            <EntryPane
              key={entry.id}
              entry={entry}
              entries={entries}
              noun={noun}
              latest={latest ?? []}
              onSave={(draft) => list.save(entry.id, draft)}
              onMerge={(keepId) =>
                void list.mergeWithUndo(
                  entry.id,
                  keepId,
                  entries.find(({ id }) => id === keepId)!.name,
                )
              }
              onDelete={() => void list.deleteWithUndo(entry.id)}
            />
          </>
        ) : (
          `Choose a ${noun}.`
        )}
      </section>
    </>
  )
}
