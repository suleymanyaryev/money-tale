import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { AppShell } from './app-shell'

// The shell mounts every feature's commands, which read the database.
vi.mock('@/features/categories', () => ({ useCategoryCommands: () => {} }))
vi.mock('@/features/items', () => ({ useItemCommands: () => {} }))
vi.mock('@/features/lists', () => ({ useListsCommands: () => {} }))
vi.mock('@/features/transactions', () => ({ useTransactionsCommands: () => {} }))
vi.mock('@/features/wallets', () => ({ useWalletCommands: () => {} }))
vi.mock('@/features/pwa', () => ({ UpdatePrompt: () => null }))
vi.mock('@/features/theme', () => ({
  saveTheme: () => {},
  ThemeError: () => null,
  useApplyTheme: () => {},
}))

afterEach(cleanup)

const open = async (path: string) => {
  const root = createRootRoute({
    component: () => (
      <AppShell>
        <Outlet />
      </AppShell>
    ),
  })
  const page = (route: string) =>
    createRoute({ getParentRoute: () => root, path: route, component: () => null })
  const router = createRouter({
    routeTree: root.addChildren([page('/'), page('/items'), page('/lists'), page('/lists/people')]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await router.load()
}

const current = () =>
  screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)

it('puts Lists after Items and before Settings', async () => {
  await open('/')
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Main' })
  const titles = within(sidebar!)
    .getAllByRole('link')
    .map((link) => link.textContent ?? '')
  const position = (title: string) => titles.findIndex((text) => text.startsWith(title))
  expect(position('Lists')).toBe(position('Items') + 1)
  expect(position('Settings')).toBe(position('Lists') + 1)
})

it('marks Lists current on a child route, in the sidebar and on the phone', async () => {
  await open('/lists/people')
  expect(await screen.findAllByRole('link', { name: /Lists/ })).toHaveLength(2)
  expect(current()).toEqual([expect.stringContaining('Lists'), 'Lists'])
})

it('marks the other sections current only on their own page', async () => {
  await open('/items')
  expect(current().every((text) => text?.includes('Items'))).toBe(true)
})
