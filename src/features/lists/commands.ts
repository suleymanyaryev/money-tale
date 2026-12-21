import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { peopleUsesQuery } from '@/db/people'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenEntry } from './stores/chosen-entry'
import { openMergeSelect } from './utils/open-merge-select'
import { deleteWithUndo } from './utils/person-actions'

/** Mounted by the app shell, so the palette lists the commands on every page. */
export function useListsCommands() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const onListsPage = pathname.startsWith('/lists')
  const onPeopleTab = pathname === '/lists/people'
  // The chosen person is not visible on other pages.
  const chosenId = useChosenEntry((state) => state.chosen)
  const people = useLiveQuery(peopleUsesQuery)
  const chosen = onPeopleTab ? people?.find(({ id }) => id === chosenId) : undefined
  const hasMergeTarget = people && people.length > 1
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'lists-people',
        title: 'People',
        // The key opens the tab only where the tab row is on screen.
        shortcut: onListsPage ? 'p' : undefined,
        run: () => void navigate({ to: '/lists/people' }),
      },
      // Only for what can happen, so the palette never offers what cannot.
      ...(chosen && hasMergeTarget
        ? [
            {
              id: 'merge-person',
              title: 'Merge person',
              run: () => openMergeSelect(chosen.id),
            },
          ]
        : []),
      ...(chosen?.uses === 0
        ? [
            {
              id: 'delete-person',
              title: 'Delete person',
              run: () => void deleteWithUndo(chosen.id),
            },
          ]
        : []),
    ],
    [navigate, onListsPage, chosen, hasMergeTarget],
  )
  useCommands(commands)
}
