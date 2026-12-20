import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenCategory } from './stores/chosen-category'
import { openMergeSelect } from './stores/merge-select'
import { deleteWithUndo } from './utils/category-actions'
import { startNewCategory } from './utils/start-new-category'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useCategoryCommands() {
  const onCategoriesPage = useRouterState({
    select: (state) => state.location.pathname === '/categories',
  })
  const categories = useLiveQuery(categoriesQuery)
  const chosenCategory = useChosenCategory((state) => state.chosen)
  // Only an active category in the list can be merged or deleted, as in its pane.
  const chosen =
    onCategoriesPage && categories?.some(({ id, archived }) => id === chosenCategory && !archived)
      ? chosenCategory
      : undefined
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-category',
        title: 'New category',
        shortcut: 'n',
        shortcutPage: '/categories',
        run: () => {
          if (onCategoriesPage && categories) {
            startNewCategory(categories)
          }
        },
      },
      ...(chosen
        ? [
            {
              id: 'merge-category',
              title: 'Merge category',
              run: () => openMergeSelect(chosen),
            },
            {
              id: 'delete-category',
              title: 'Delete category',
              run: () => void deleteWithUndo(chosen),
            },
          ]
        : []),
    ],
    [onCategoriesPage, categories, chosen],
  )
  useCommands(commands)
}
