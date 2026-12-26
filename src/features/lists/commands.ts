import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { mergeChoices, whyNotDelete } from './logic/entries'
import { useChosenEntry } from './stores/chosen-entry'
import { listTabs, lists } from './utils/lists'
import { openMergeSelect } from './utils/open-merge-select'

/** The panes the chosen entry is acted on from. */
const entryPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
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
  const hasMergeTarget = chosen !== undefined && mergeChoices(entries ?? [], chosen.id).length > 0
  const noun = openTab?.noun ?? 'list entry'
  const commands = useMemo<Command[]>(() => {
    const stepTab = (by: 1 | -1) => {
      const { to } = listTabs.at((listTabs.indexOf(openTab!) + by) % listTabs.length)!
      void navigate({ to })
    }
    return [
      ...listTabs.map(({ to, title, key, commandId }) => ({
        id: commandId,
        title,
        shortcut: key,
        group: 'Lists',
        // The key opens the tab only where the tab row is on screen.
        shortcutPage: '/lists',
        run: () => void navigate({ to }),
      })),
      {
        id: 'previous-list',
        title: 'Lists: previous tab',
        shortcut: 'prefix [',
        group: 'Lists',
        shortcutPage: '/lists',
        usable: openTab !== undefined,
        run: () => stepTab(-1),
      },
      {
        id: 'next-list',
        title: 'Lists: next tab',
        shortcut: 'prefix ]',
        group: 'Lists',
        shortcutPage: '/lists',
        usable: openTab !== undefined,
        run: () => stepTab(1),
      },
      {
        id: 'merge-entry',
        title: `Merge ${noun}`,
        shortcut: 'prefix m',
        group: 'Lists',
        shortcutPage: '/lists',
        panes: entryPanes,
        usable: hasMergeTarget,
        run: () => openMergeSelect(chosen!.id),
      },
      {
        id: 'delete-entry',
        title: `Delete ${noun}`,
        shortcut: 'prefix x',
        group: 'Lists',
        shortcutPage: '/lists',
        panes: entryPanes,
        usable: chosen !== undefined && !whyNotDelete(chosen),
        run: () => void openTab!.deleteWithUndo(chosen!.id),
      },
    ]
  }, [navigate, openTab, chosen, hasMergeTarget, noun])
  useCommands(commands)
}
