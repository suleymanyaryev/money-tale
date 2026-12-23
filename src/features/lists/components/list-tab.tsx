import { useEffect } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { sortEntries } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { chooseEntry } from '../utils/choose-entry'
import type { List } from '../utils/lists'
import { ChosenEntry } from './chosen-entry'
import { EntryList } from './entry-list'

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
  const loaded = entries !== undefined
  // Changing tab leaves this page, and the next tab starts with nothing chosen. It waits for the
  // entries because StrictMode cleans up once on mount, which would drop a person chosen on the
  // Debts page.
  useEffect(() => (loaded ? () => chooseEntry(undefined) : undefined), [loaded])
  if (!entries) {
    return null
  }

  const shown = sortEntries(entries)
  // An entry deleted in another tab is no longer chosen.
  const entry = shown.find(({ id }) => id === chosenId)

  return (
    // The tab row above the list is in no pane: its prefix keys or the mouse reach it.
    <Panes entry={1}>
      <Pane
        number={1}
        start={focusChosenRow}
        className={cn('row-start-2 min-h-0 min-w-0 lg:col-start-1', entry && 'hidden lg:block')}
      >
        <section
          aria-label={title}
          className="h-full overflow-auto border-edge bg-sunk px-3.5 pb-3.5 lg:border-r"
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
      </Pane>

      <Pane
        number={2}
        usable={entry !== undefined}
        start={focusFirstControl}
        className={cn(
          'row-start-2 min-h-0 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1',
          !entry && 'hidden lg:block',
        )}
      >
        <section
          aria-label={noun.replace(/^./, (first) => first.toUpperCase())}
          className={cn(
            'h-full overflow-auto p-5 lg:p-8',
            !entry && 'grid place-content-center text-muted',
          )}
        >
          {entry ? (
            <ChosenEntry key={entry.id} list={list} entry={entry} entries={entries} />
          ) : (
            `Choose a ${noun}.`
          )}
        </section>
      </Pane>
    </Panes>
  )
}
