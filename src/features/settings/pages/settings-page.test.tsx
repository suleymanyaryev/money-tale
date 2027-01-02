import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { requestPersistentStorage } from '@/features/pwa'
import { useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { SettingsPage } from './settings-page'

// The page reads the database and the other features, which cannot start under test.
vi.mock('@/db/settings', () => ({
  metaQuery: () => ({}),
  saveSetting: () => {},
  settingQuery: () => ({}),
}))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => [] }))
vi.mock('@/features/backup', () => ({ BackupSettings: () => null }))
vi.mock('@/features/currencies', () => ({
  CurrenciesSettings: () => <button type="button">Main currency</button>,
}))
vi.mock('@/features/scanning', () => ({ ScanningSettings: () => null }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
  isDevWindow: false,
}))

afterEach(() => {
  cleanup()
  build.isDesktopApp = false
})

function WithPaneKeys() {
  usePaneCommands()
  useShortcutListener('/settings')
  return <SettingsPage />
}

const page = () => screen.getByRole('region', { name: 'Settings' })

it('is one pane that takes the keyboard as the page opens, so Tab starts at its top', async () => {
  const user = userEvent.setup()
  render(<WithPaneKeys />)
  expect(page().matches(':focus')).toBe(true)

  await user.tab()
  expect(screen.getByRole('button', { name: 'Main currency' }).matches(':focus')).toBe(true)
  await user.keyboard('{Control>}b{/Control}1')
  expect(screen.getByRole('button', { name: 'Main currency' }).matches(':focus')).toBe(true)
})

it('shows no pane number while armed', async () => {
  const user = userEvent.setup()
  render(<WithPaneKeys />)
  await user.keyboard('{Control>}b{/Control}')

  expect(screen.queryByText('1', { selector: '[data-pane] > span' })).toBeNull()
})

it('ends with the group of the profile', () => {
  render(<WithPaneKeys />)
  const groups = screen.getAllByRole('heading', { level: 2 })
  expect(groups.at(-1)?.textContent).toBe('Profile')
  expect(screen.getAllByRole('button').at(-1)?.textContent).toBe('Exit')
})

it('has every row under the title of a group', () => {
  render(<WithPaneKeys />)
  const titles = screen.getAllByRole('heading', { level: 2 }).map((title) => title.textContent)
  expect(titles).toEqual(['Appearance', 'App', 'Profile'])
  const app = screen.getByRole('heading', { name: 'App' }).parentElement?.textContent
  expect(app?.trimEnd().endsWith('Keyboard shortcutsShow')).toBe(true)
})

it('has one row for the keys, with a button, and no list', () => {
  render(<WithPaneKeys />)
  expect(screen.getByRole('button', { name: 'Show' })).toBeTruthy()
  expect(screen.getByText('Keyboard shortcuts').parentElement?.textContent.trim()).toBe(
    'Keyboard shortcutsShow',
  )
  expect(screen.queryByText('Go to pane 2')).toBeNull()
  expect(screen.queryByText(/is the prefix/)).toBeNull()
})

it('says in the web app whether the data is protected and the app works offline', async () => {
  // With no storage to ask, the browser has not promised anything, so the row offers to ask again.
  await requestPersistentStorage()
  render(<SettingsPage />)
  expect(screen.getByText('Protected from automatic clearing')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Ask again/ })).toBeTruthy()
  expect(screen.getByText('Works offline')).toBeTruthy()
  expect(screen.getByText('Version')).toBeTruthy()
})

it('leaves the browser storage and offline lines out of the desktop app, and keeps the version', () => {
  build.isDesktopApp = true
  render(<SettingsPage />)
  expect(screen.queryByText('Protected from automatic clearing')).toBeNull()
  expect(screen.queryByRole('button', { name: /Ask again/ })).toBeNull()
  expect(screen.queryByRole('button', { name: 'About protection' })).toBeNull()
  expect(screen.queryByText('Works offline')).toBeNull()
  expect(screen.getByText('Stored on this device since')).toBeTruthy()
  expect(screen.getByText('Version')).toBeTruthy()
})
