import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { eventsUsesQuery } from '@/db/events'
import { peopleUsesQuery } from '@/db/people'
import { shopsUsesQuery } from '@/db/shops'
import { tagsUsesQuery } from '@/db/tags'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import type { Entry } from './logic/entries'
import { useChosenEntry } from './stores/chosen-entry'
import { deleteEventWithUndo } from './utils/event-actions'
import { openMergeSelect } from './utils/open-merge-select'
import { deletePersonWithUndo } from './utils/person-actions'
import { deleteShopWithUndo } from './utils/shop-actions'
import { deleteTagWithUndo } from './utils/tag-actions'

type Query<T> = Parameters<typeof useLiveQuery<T>>[0]

interface Tab {
  to: '/lists/people' | '/lists/events' | '/lists/tags' | '/lists/shops'
  title: string
  key: string
  noun: string
  usesQuery: Query<Entry>
  deleteWithUndo: (id: string) => Promise<void>
}

const tabs: Tab[] = [
  {
    to: '/lists/people',
    title: 'People',
    key: 'p',
    noun: 'person',
    usesQuery: peopleUsesQuery,
    deleteWithUndo: deletePersonWithUndo,
  },
  {
    to: '/lists/events',
    title: 'Events',
    key: 'e',
    noun: 'event',
    usesQuery: eventsUsesQuery,
    deleteWithUndo: deleteEventWithUndo,
  },
  {
    to: '/lists/tags',
    title: 'Tags',
    key: 'g',
    noun: 'tag',
    usesQuery: tagsUsesQuery,
    deleteWithUndo: deleteTagWithUndo,
  },
  {
    to: '/lists/shops',
    title: 'Shops',
    key: 'o',
    noun: 'shop',
    usesQuery: shopsUsesQuery,
    deleteWithUndo: deleteShopWithUndo,
  },
]

/** Mounted by the app shell, so the palette lists the commands on every page. */
export function useListsCommands() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const onListsPage = pathname.startsWith('/lists')
  const openTab = tabs.find(({ to }) => to === pathname)
  // The chosen entry is not visible on other pages.
  const chosenId = useChosenEntry((state) => state.chosen)
  const entries = useLiveQuery((openTab ?? tabs[0]!).usesQuery)
  const chosen = openTab ? entries?.find(({ id }) => id === chosenId) : undefined
  const hasMergeTarget = entries && entries.length > 1
  const commands = useMemo<Command[]>(
    () => [
      ...tabs.map(({ to, title, key }) => ({
        id: `lists-${title.toLowerCase()}`,
        title,
        // The key opens the tab only where the tab row is on screen.
        shortcut: onListsPage ? key : undefined,
        run: () => void navigate({ to }),
      })),
      // Only for what can happen, so the palette never offers what cannot.
      ...(openTab && chosen && hasMergeTarget
        ? [
            {
              id: `merge-${openTab.noun}`,
              title: `Merge ${openTab.noun}`,
              run: () => openMergeSelect(chosen.id),
            },
          ]
        : []),
      ...(openTab && chosen?.uses === 0
        ? [
            {
              id: `delete-${openTab.noun}`,
              title: `Delete ${openTab.noun}`,
              run: () => void openTab.deleteWithUndo(chosen.id),
            },
          ]
        : []),
    ],
    [navigate, onListsPage, openTab, chosen, hasMergeTarget],
  )
  useCommands(commands)
}
