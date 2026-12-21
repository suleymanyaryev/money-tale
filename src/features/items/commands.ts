import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { itemsQuery } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenItem } from './stores/chosen-item'
import { deleteWithUndo } from './utils/item-actions'
import { openMergeSelect } from './utils/open-merge-select'

/** Mounted by the app shell, so the palette lists the commands on every page. */
export function useItemCommands() {
  const onItemsPage = useRouterState({ select: (state) => state.location.pathname === '/items' })
  // The chosen item is not visible on other pages.
  const chosenId = useChosenItem((state) => state.chosen)
  const items = useLiveQuery(itemsQuery)
  const chosen = onItemsPage ? items?.find(({ id }) => id === chosenId) : undefined
  const hasChildren = chosen && items?.some(({ parentId }) => parentId === chosen.id)
  const hasMergeTarget = items && items.length > 1
  const commands = useMemo<Command[]>(
    () =>
      // Only for what can happen, so the palette never offers what cannot.
      chosen && !hasChildren
        ? [
            ...(hasMergeTarget
              ? [
                  {
                    id: 'merge-item',
                    title: 'Merge item',
                    run: () => openMergeSelect(chosen.id),
                  },
                ]
              : []),
            {
              id: 'delete-item',
              title: 'Delete item',
              run: () => void deleteWithUndo(chosen.id),
            },
          ]
        : [],
    [chosen, hasChildren, hasMergeTarget],
  )
  useCommands(commands)
}
