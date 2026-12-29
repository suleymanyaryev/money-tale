import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { RestoreCheck } from '../logic/restore-check'
import { RestoreDialog } from './restore-dialog'

type Summary = Extract<RestoreCheck, { ok: true }>['summary']

const fewWallets: Summary = {
  madeAt: '2026-12-20T18:42:00',
  transactions: 1284,
  wallets: [
    { id: 'cash', name: 'Cash TMT', balance: 184_050, currency: 'TMT' },
    { id: 'card', name: 'Card', balance: 1_250_000, currency: 'TMT' },
    { id: 'dollars', name: 'Dollars', balance: 40_000, currency: 'USD' },
  ],
  lastTransaction: '2026-12-19',
}

const manyWallets: Summary = {
  ...fewWallets,
  transactions: 20_000,
  wallets: [
    ...fewWallets.wallets,
    {
      id: 'long',
      name: 'The savings for the flat in Ashgabat and its repairs',
      balance: 123_456_789,
      currency: 'TMT',
    },
    { id: 'credit', name: 'Credit card', balance: -215_300, currency: 'TMT' },
    ...Array.from({ length: 10 }, (_, index) => ({
      id: `envelope-${index + 1}`,
      name: `Envelope ${index + 1}`,
      balance: 10_000 * (index + 1),
      currency: 'TMT' as const,
    })),
  ],
}

const meta = preview.meta({
  component: RestoreDialog,
  args: {
    check: { ok: true, summary: fewWallets },
    savesCopy: true,
    onCancel: fn(),
    onRestore: fn(),
    onPassword: fn(() => Promise.resolve(false)),
  },
})

// The dialog is outside the story's own element, so the stories look for it on the whole screen.
export const FewWallets = meta.story({
  play: async () => {
    await expect(await screen.findByRole('dialog', { name: 'Restore this backup?' })).toBeVisible()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus())
  },
})

export const ManyWallets = meta.story({
  args: { check: { ok: true, summary: manyWallets } },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Restore' })).toBeVisible()
  },
})

export const IntoAnEmptyApp = meta.story({
  args: { savesCopy: false },
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await expect(dialog).not.toHaveTextContent('safety copy')
  },
})

export const NoTransactions = meta.story({
  args: {
    check: {
      ok: true,
      summary: {
        ...fewWallets,
        transactions: 0,
        wallets: [{ id: 'cash', name: 'Cash TMT', balance: 0, currency: 'TMT' }],
        lastTransaction: null,
      },
    },
  },
  play: async () => {
    await expect(await screen.findByText('None')).toBeVisible()
  },
})

export const ManyWalletsOnAPhone = meta.story({
  args: { check: { ok: true, summary: manyWallets } },
  globals: { viewport: { value: 'mobile1' } },
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await expect(dialog.scrollWidth).toBe(dialog.clientWidth)
    await expect(screen.getByRole('button', { name: 'Restore' })).toBeVisible()
  },
})

export const NotABackup = meta.story({
  args: { check: { ok: false, refusal: 'not-backup' } },
  play: async () => {
    await expect(await screen.findByText(/not a Money Tale backup/)).toBeVisible()
  },
})

export const Damaged = meta.story({
  args: { check: { ok: false, refusal: 'damaged' } },
  play: async () => {
    await expect(await screen.findByText(/This backup is damaged/)).toBeVisible()
  },
})

export const FromANewerApp = meta.story({
  args: { check: { ok: false, refusal: 'newer' } },
  play: async () => {
    await expect(await screen.findByText(/Update the app first/)).toBeVisible()
  },
})

export const RefusedOnAPhone = meta.story({
  args: { check: { ok: false, refusal: 'newer' } },
  globals: { viewport: { value: 'mobile1' } },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Close' })).toBeVisible()
  },
})

export const Restoring = meta.story({
  args: { restoring: true },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Restoring…' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    await expect(cancel).toHaveAttribute('aria-disabled', 'true')
    await waitFor(() => expect(cancel).toHaveFocus())
  },
})

const passwordField = () => screen.findByLabelText('Password of this backup')

export const AsksPassword = meta.story({
  args: { check: undefined },
  play: async () => {
    const field = await passwordField()
    await waitFor(() => expect(field).toHaveFocus())
  },
})

export const WrongPassword = meta.story({
  args: { check: undefined },
  play: async () => {
    const field = await passwordField()
    await waitFor(() => expect(field).toHaveFocus())
    await userEvent.type(field, 'sesame{Enter}')
    await expect(await screen.findByText('Wrong password')).toBeVisible()
    await expect(field).toHaveFocus()
  },
})
