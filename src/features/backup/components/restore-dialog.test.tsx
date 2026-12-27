import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  useCommands,
  useCommandStore,
  useShortcutListener,
  type Command,
} from '@/shared/commands/commands'
import type { RestoreCheck } from '../logic/restore-check'
import { RestoreDialog } from './restore-dialog'

afterEach(cleanup)

const good: RestoreCheck = {
  ok: true,
  summary: {
    madeAt: '2026-12-20T18:42:00',
    transactions: 1284,
    wallets: [
      { id: 'cash', name: 'Cash', balance: 184_050, currency: 'TMT' },
      { id: 'card', name: 'Card', balance: -5000, currency: 'USD' },
    ],
    lastTransaction: '2026-12-19',
  },
}

const dialog = () => screen.getByRole('dialog')
const onPassword = () => Promise.resolve(false)

it('shows what is in the file', () => {
  render(
    <RestoreDialog
      check={good}
      savesCopy
      onCancel={vi.fn()}
      onRestore={vi.fn()}
      onPassword={onPassword}
    />,
  )

  expect(dialog().textContent).toContain('20 December 2026 at 18:42')
  expect(dialog().textContent).toContain('1,284')
  expect(dialog().textContent).toContain('19 Dec 2026')
  expect(dialog().textContent).toContain('A safety copy of the data you have now')
  const wallets = within(dialog()).getAllByRole('listitem')
  expect(wallets.map((wallet) => wallet.textContent)).toEqual([
    'Cash1,840.50 TMT',
    'Card−50.00 USD',
  ])
})

it.each([
  ['not-backup', 'This is not a Money Tale backup.'],
  ['damaged', 'This backup is damaged.'],
  ['newer', 'Update the app first.'],
] as const)('refuses a file that is %s, with nothing to restore', (refusal, reason) => {
  render(
    <RestoreDialog
      check={{ ok: false, refusal }}
      savesCopy={false}
      onCancel={vi.fn()}
      onRestore={vi.fn()}
      onPassword={onPassword}
    />,
  )

  expect(dialog().textContent).toContain(reason)
  expect(dialog().textContent).toContain('Nothing was changed.')
  expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy()
})

// As the Settings group will use it: mounted only while a chosen file waits for an answer.
function Chooser({ check, onRestore }: { check?: RestoreCheck; onRestore: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Restore a backup
      </button>
      {open && (
        <RestoreDialog
          check={check}
          savesCopy
          onCancel={() => setOpen(false)}
          onRestore={onRestore}
          onPassword={onPassword}
        />
      )}
    </>
  )
}

const chooser = () => screen.getByRole('button', { name: 'Restore a backup' })
const focused = (name: string) => screen.getByRole('button', { name }).matches(':focus')

async function openByKeyboard(check: RestoreCheck | undefined, onRestore = vi.fn()) {
  const user = userEvent.setup()
  render(<Chooser check={check} onRestore={onRestore} />)
  await user.tab()
  await user.keyboard('{Enter}')
  return user
}

it('takes the keyboard on Cancel, so that Enter alone replaces nothing', async () => {
  const onRestore = vi.fn()
  const user = await openByKeyboard(good, onRestore)
  await waitFor(() => expect(focused('Cancel')).toBe(true))

  await user.keyboard('{Enter}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(onRestore).not.toHaveBeenCalled()
  await waitFor(() => expect(chooser().matches(':focus')).toBe(true))
})

it('restores with Tab and Enter', async () => {
  const onRestore = vi.fn()
  const user = await openByKeyboard(good, onRestore)
  await waitFor(() => expect(focused('Cancel')).toBe(true))

  await user.tab()
  await user.keyboard('{Enter}')
  expect(onRestore).toHaveBeenCalledOnce()
})

it.each([good, { ok: false, refusal: 'damaged' }] as const)(
  'is left with Esc, and the keyboard returns to where it was (file read: $ok)',
  async (check) => {
    const onRestore = vi.fn()
    const user = await openByKeyboard(check, onRestore)
    await waitFor(() => expect(focused(check.ok ? 'Cancel' : 'Close')).toBe(true))

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onRestore).not.toHaveBeenCalled()
    await waitFor(() => expect(chooser().matches(':focus')).toBe(true))
  },
)

it('closes a refusal with its button', async () => {
  const user = await openByKeyboard({ ok: false, refusal: 'newer' })
  await waitFor(() => expect(focused('Close')).toBe(true))

  await user.keyboard('{Enter}')
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('asks a protected file for its password, and is left with Esc back to where it was', async () => {
  const user = await openByKeyboard(undefined)
  await waitFor(() =>
    expect(screen.getByLabelText('Password of this backup').matches(':focus')).toBe(true),
  )
  expect(dialog().textContent).not.toContain('Restore replaces everything')

  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  await waitFor(() => expect(chooser().matches(':focus')).toBe(true))
})

// React hands an event up to what mounted the dialog, though the dialog is elsewhere on the page.
it('does not submit a form that it is mounted in, as the first start screen has one', async () => {
  const outer = vi.fn()
  const asked = vi.fn(onPassword)
  const user = userEvent.setup()
  render(
    <form onSubmit={outer}>
      <RestoreDialog
        check={undefined}
        savesCopy
        onCancel={vi.fn()}
        onRestore={vi.fn()}
        onPassword={asked}
      />
    </form>,
  )
  await waitFor(() =>
    expect(screen.getByLabelText('Password of this backup').matches(':focus')).toBe(true),
  )

  await user.keyboard('sesame{Enter}')

  await waitFor(() => expect(asked).toHaveBeenCalledWith('sesame'))
  expect(outer).not.toHaveBeenCalled()
})

it('promises no safety copy when none is made', () => {
  render(
    <RestoreDialog
      check={good}
      savesCopy={false}
      onCancel={vi.fn()}
      onRestore={vi.fn()}
      onPassword={onPassword}
    />,
  )

  expect(dialog().textContent).toContain('Restore replaces everything')
  expect(dialog().textContent).not.toContain('safety copy')
})

const goElsewhere = vi.fn()
const commands: Command[] = [
  { id: 'prefix', title: 'By the prefix', shortcut: 'prefix g', run: goElsewhere },
  { id: 'mod', title: 'By Cmd', shortcut: 'mod+s', run: goElsewhere },
]

function Behind({ open }: { open: boolean }) {
  useCommands(commands)
  useShortcutListener('/')
  return (
    open && (
      <RestoreDialog
        check={good}
        savesCopy
        onCancel={vi.fn()}
        onRestore={vi.fn()}
        onPassword={onPassword}
      />
    )
  )
}

it('lets no shortcut act behind it, and lets them act again once it is gone', async () => {
  // The store is one for all test files that Bun runs together.
  useCommandStore.setState({ groups: new Map(), armed: false, paletteOpen: false })
  const user = userEvent.setup()
  const { rerender } = render(<Behind open />)
  await waitFor(() => expect(focused('Cancel')).toBe(true))

  await user.keyboard('{Meta>}k{/Meta}{Control>}k{/Control}{Control>}b{/Control}g{Meta>}s{/Meta}')
  expect(useCommandStore.getState()).toMatchObject({ paletteOpen: false, armed: false })
  expect(goElsewhere).not.toHaveBeenCalled()

  rerender(<Behind open={false} />)
  await user.keyboard('{Control>}b{/Control}g{Meta>}s{/Meta}')
  expect(goElsewhere).toHaveBeenCalledTimes(2)
})
