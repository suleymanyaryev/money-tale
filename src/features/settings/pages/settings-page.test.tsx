import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { SettingsPage } from './settings-page'

// The page reads the database and the other features, which cannot start under test.
vi.mock('@/db/settings', () => ({ metaQuery: () => ({}) }))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => [] }))
vi.mock('@/features/backup', () => ({ BackupSettings: () => null }))
vi.mock('@/features/currencies', () => ({
  MainCurrencySettings: () => <button type="button">Main currency</button>,
  RatesSettings: () => null,
}))
vi.mock('@/features/pwa', () => ({
  requestPersistentStorage: () => {},
  usePwa: () => false,
  useStorage: () => true,
}))
vi.mock('@/features/theme', () => ({
  themes: ['system', 'light', 'dark'],
  useThemeChoice: () => ({ theme: 'system', saving: false, choose: () => {} }),
}))

afterEach(cleanup)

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
  expect(screen.getByText(/is the prefix/)).toBeTruthy()
})

it('lists every shortcut with its prefix, also one that would do nothing now', () => {
  render(<WithPaneKeys />)
  act(() =>
    useCommandStore.setState(({ groups }) => ({
      groups: new Map(groups).set(Symbol('test'), [
        { id: 'undo', title: 'Undo', shortcut: 'prefix u', usable: false, run: () => {} },
      ]),
    })),
  )
  expect(screen.getByText('Undo').parentElement?.textContent).toBe('UndoCtrl+B U')
  expect(screen.getByText('Go to pane 2').parentElement?.textContent).toBe('Go to pane 2Ctrl+B 2')
})

it('lists a key once, also while a part of the page has it too', () => {
  render(<WithPaneKeys />)
  const change = { id: 'change-rate', title: 'Change rate', shortcut: 'prefix e' } as const
  act(() =>
    useCommandStore.setState(({ groups }) => ({
      groups: new Map(groups)
        .set(Symbol('card'), [{ ...change, run: () => {} }])
        .set(Symbol('shell'), [{ ...change, usable: false, run: () => {} }]),
    })),
  )
  expect(screen.getAllByText('Change rate')).toHaveLength(1)
})
