import { useEffect } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { withArticle } from '@/shared/names/with-article'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { sortEntries } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { useTabRow } from '../stores/tab-row'
import { chooseEntry } from '../utils/choose-entry'
import { forgetOpenedTab } from '../utils/forget-opened-tab'
import type { List } from '../utils/lists'
import { ChosenEntry } from './chosen-entry'
import { EntryList } from './entry-list'
import { ListTabs } from './list-tabs'

interface ListTabProps {
  list: List
}

/**
 * Both panes sit in the grid of `ListsPage`. Each tab page only says what its list is called and
 * which database functions it uses.
 */
export function ListTab({ list }: ListTabProps) {
  const { title, noun, marker } = list
  const entries = useLiveQuery(list.usesQuery)
  const chosenId = useChosenEntry((state) => state.chosen)
  // Changing tab leaves this page, and the next tab starts with nothing chosen.
  useEffect(() => () => chooseEntry(undefined), [])
  const header = (
    <header className="p-3.5">
      <h1 className="text-xl font-bold">Lists</h1>
      <ListTabs openTab={list.to} />
    </header>
  )
  if (!entries) {
    // The title and the tabs stay in place while the list of the next tab loads.
    return <div className="border-edge bg-sunk lg:border-r">{header}</div>
  }

  const shown = sortEntries(entries)
  // An entry deleted in another tab is no longer chosen.
  const entry = shown.find(({ id }) => id === chosenId)
  const startOnRowOrTab = (pane: HTMLElement) => {
    const fromTabRow = useTabRow.getState().opening === list.to
    if (!fromTabRow) {
      // An empty list never takes the keyboard, which would forget the tab opened before this one.
      forgetOpenedTab()
    }
    if (fromTabRow || shown.length === 0) {
      pane.querySelector<HTMLElement>('a[tabindex="0"]')?.focus()
    } else {
      focusChosenRow(pane)
    }
  }

  return (
    <Panes entry={1}>
      <Pane
        number={1}
        name="list"
        start={startOnRowOrTab}
        className={cn(
          'flex min-h-0 min-w-0 flex-col border-edge bg-sunk lg:border-r',
          entry && 'hidden lg:flex',
        )}
      >
        {header}
        <ScrollArea
          role="region"
          aria-label={title}
          onFocus={() => forgetOpenedTab()}
          className="flex-1"
          contentClassName="px-3.5 pb-3.5"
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
        name="form"
        usable={entry !== undefined}
        start={focusFirstControl}
        className={cn('min-h-0 min-w-0 lg:col-start-2', !entry && 'hidden lg:block')}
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
            `Choose ${withArticle(noun)}.`
          )}
        </ScrollArea>
      </Pane>
    </Panes>
  )
}
