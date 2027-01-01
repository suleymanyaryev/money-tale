import { useRouterState } from '@tanstack/react-router'

/** The key of the open entry of the browser's history, which Back finds again. Undefined on other pages. */
export const useItemsEntry = () =>
  useRouterState({
    select: ({ location }) =>
      location.pathname === '/items' ? location.state.__TSR_key : undefined,
  })
