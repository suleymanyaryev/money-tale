import { expect, fn } from 'storybook/test'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import preview from '../../../../.storybook/preview'
import { WalletPane } from './wallet-pane'

const meta = preview.meta({
  component: WalletPane,
  args: {
    mainCurrency: 'TMT',
    uses: { hasTransactions: 0, inHeader: 0 },
    onSave: fn(async () => {}),
  },
  parameters: { layout: 'padded' },
})

export const New = meta.story()

export const Existing = meta.story({
  args: {
    wallet: { name: 'Home Balance', currency: 'USD', openingBalance: 500_000, balance: 650_000 },
    canMoveUp: true,
    canMoveDown: true,
  },
})

export const Used = meta.story({
  args: {
    wallet: { name: 'Home Balance', currency: 'USD', openingBalance: 500_000, balance: 650_000 },
    uses: { hasTransactions: 1, inHeader: 0 },
    canMoveUp: true,
    canMoveDown: true,
  },
})

export const Overdrawn = meta.story({
  args: { wallet: { name: 'Card', currency: 'TMT', openingBalance: 0, balance: -184_050 } },
})

export const RefusedAmount = meta.story({
  args: { wallet: { name: 'Cash', currency: 'TMT', openingBalance: 0, balance: 0 } },
  play: async ({ canvas, userEvent }) => {
    const balance = canvas.getByLabelText('Opening balance')
    await userEvent.clear(balance)
    await userEvent.type(balance, '1.840{Enter}')
    await expect(await canvas.findByText('at most 2 decimals')).toBeVisible()
  },
})

export const RefusedName = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add wallet' }))
    await expect(await canvas.findByText('Type a name.')).toBeVisible()
  },
})

export const UsedName = meta.story({
  args: {
    onSave: () => Promise.reject(new NameTakenError('Another wallet already has this name.')),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Cash{Enter}')
    await expect(await canvas.findByText('Another wallet already has this name.')).toBeVisible()
  },
})

export const Archived = meta.story({
  args: {
    wallet: { name: 'Old card', currency: 'USD', openingBalance: 0, balance: 0, archived: 1 },
  },
})

export const CannotBeChanged = meta.story({
  args: {
    wallet: { name: 'Cash', currency: 'TMT', openingBalance: 0, balance: 0 },
    onSave: () =>
      Promise.reject(
        new IntegrityError('An archived wallet cannot be changed. Bring it back first.'),
      ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), '2{Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Bring it back first.')
    await expect(canvas.queryByText('Another wallet already has this name.')).toBeNull()
  },
})

const counted = {
  wallet: { name: 'Cash', currency: 'TMT' as const, openingBalance: 50_000, balance: 41_250 },
  canMoveDown: true,
  onCount: fn(async () => {}),
}

export const CountWithADifference = meta.story({
  args: counted,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Count' }))
    await userEvent.keyboard('300+80+20')
    await expect(canvas.getByRole('status')).toHaveTextContent('−12.50 TMT')
  },
})

export const CountAgreeing = meta.story({
  args: counted,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Count' }))
    await userEvent.keyboard('412.50')
    await expect(canvas.getByRole('status')).toHaveTextContent('Agrees')
  },
})

export const CountRefused = meta.story({
  args: counted,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Count' }))
    await userEvent.keyboard('300+x')
    await expect(canvas.getByRole('status')).toHaveTextContent('not a number')
  },
})
