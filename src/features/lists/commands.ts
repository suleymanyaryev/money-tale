import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { mergeChoices, whyNotDelete } from './logic/entries'
import { useChosenEntry } from './stores/chosen-entry'
import { listTabs, lists } from './utils/lists'
import { openMergeSelect } from './utils/open-merge-select'

/** Mounted by the app shell, so the palette lists the commands on every page. */
export function useListsCommands() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const openTab = listTabs.find(({ to }) => to === pathname)
  // The chosen entry is not visible on other pages.
  const chosenId = useChosenEntry((state) => state.chosen)
  const entries = useLiveQuery((openTab ?? lists.people).usesQuery)
  const chosen = openTab
    ? entries?.find(({ id, builtIn }) => id === chosenId && !builtIn)
    : undefined
  const hasMergeTarget = entries && chosen && mergeChoices(entries, chosen.id).length > 0
  const commands = useMemo<Command[]>(
    () => [
      ...listTabs.map(({ to, title, key }) => ({
        id: `lists-${title.toLowerCase()}`,
        title,
        shortcut: key,
        // The key opens the tab only where the tab row is on screen.
        shortcutPage: '/lists',
        run: () => void navigate({ to }),
      })),
      // Only for what can happen, so the palette never offers what cannot.
      ...(openTab && hasMergeTarget
        ? [
            {
              id: `merge-${openTab.noun}`,
              title: `Merge ${openTab.noun}`,
              run: () => openMergeSelect(chosen.id),
            },
          ]
        : []),
      ...(openTab && chosen && !whyNotDelete(chosen)
        ? [
            {
              id: `delete-${openTab.noun}`,
              title: `Delete ${openTab.noun}`,
              run: () => void openTab.deleteWithUndo(chosen.id),
            },
          ]
        : []),
    ],
    [navigate, openTab, chosen, hasMergeTarget],
  )
  useCommands(commands)
}
