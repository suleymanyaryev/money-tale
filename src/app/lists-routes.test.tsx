import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { routeTree } from '@/routeTree.gen'

// The real root needs the database and the app shell.
vi.mock('@/routes/__root', () => ({ Route: createRootRoute({ component: Outlet }) }))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { latestOf?: string }) =>
    query.latestOf === undefined ? [{ id: 'wife', name: 'Wife', uses: 3 }] : [],
}))
vi.mock('@/db/people', () => ({
  peopleUsesQuery: {},
  latestTransactionsOfPersonQuery: (latestOf: string) => ({ latestOf }),
  savePerson: vi.fn(),
  mergePerson: vi.fn(),
  deletePerson: vi.fn(),
  restorePerson: vi.fn(),
}))

afterEach(cleanup)

const open = async (path: string) => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await router.load()
  return router
}

it('sends /lists to the People tab', async () => {
  const router = await open('/lists')
  expect(await screen.findByRole('region', { name: 'People' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/lists/people')
})

it('draws the title and the tab row above the People list, with the tab current', async () => {
  await open('/lists/people')
  expect(await screen.findByRole('heading', { name: 'Lists' })).toBeTruthy()
  const tab = screen.getByRole('link', { name: 'People' })
  expect(tab.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('button', { name: /@Wife/ })).toBeTruthy()
})

it('opens the People tab from its link', async () => {
  const user = userEvent.setup()
  const router = await open('/lists/people')
  await user.click(await screen.findByRole('link', { name: 'People' }))
  expect(router.state.location.pathname).toBe('/lists/people')
})
