import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'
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

beforeEach(() => useCommandStore.setState({ armed: false, paletteOpen: false }))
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

const sidebar = () => within(screen.getAllByRole('navigation', { name: 'Main' })[0]!)

it('shows the letter of each page only while armed, and the prefix all the time', async () => {
  vi.stubGlobal('navigator', { ...navigator, platform: 'MacIntel' })
  await open('/')
  expect(sidebar().getByRole('link', { name: /Items/ }).textContent).toBe('Items')
  expect(sidebar().getByRole('button', { name: /Commands/ }).parentElement?.textContent).toContain(
    '⌃B',
  )

  act(() => useCommandStore.setState({ armed: true }))
  expect(sidebar().getByRole('link', { name: /Items/ }).textContent).toBe('Items⌃B I')
  vi.unstubAllGlobals()
})

it('opens a page with the prefix and its letter', async () => {
  const user = userEvent.setup()
  await open('/')
  await user.keyboard('{Control>}b{/Control}i')
  expect(current().every((text) => text?.includes('Items'))).toBe(true)
})
