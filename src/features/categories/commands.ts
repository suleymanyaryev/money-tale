import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { startNewCategory } from './utils/start-new-category'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useCategoryCommands() {
  const onCategoriesPage = useRouterState({
    select: (state) => state.location.pathname === '/categories',
  })
  const categories = useLiveQuery(categoriesQuery)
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
    ],
    [onCategoriesPage, categories],
  )
  useCommands(commands)
}
