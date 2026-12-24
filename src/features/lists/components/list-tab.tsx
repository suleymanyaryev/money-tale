import { useEffect } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'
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
  // Changing tab leaves this page, and the next tab starts with nothing chosen.
  useEffect(() => () => chooseEntry(undefined), [])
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
        <ScrollArea
          role="region"
          aria-label={title}
          className="h-full border-edge bg-sunk lg:border-r"
          // Room for the line of the active pane, which would cover the outline of the first row.
          contentClassName="px-3.5 pt-1.5 pb-3.5"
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
        </ScrollArea>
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
        <ScrollArea
          role="region"
          aria-label={noun.replace(/^./, (first) => first.toUpperCase())}
          className="h-full"
          contentClassName={cn(
            'p-5 lg:p-8',
            !entry && 'grid min-h-full place-content-center text-muted',
          )}
        >
          {entry ? (
            <ChosenEntry key={entry.id} list={list} entry={entry} entries={entries} />
          ) : (
            `Choose a ${noun}.`
          )}
        </ScrollArea>
      </Pane>
    </Panes>
  )
}
