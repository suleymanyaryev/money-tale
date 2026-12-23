import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

/** For a story with a link, which needs a router around it. */
export function withRouter(Story: () => ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: Story }),
    history: createMemoryHistory(),
  })
  return <RouterProvider router={router} />
}
