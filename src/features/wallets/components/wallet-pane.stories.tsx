import { expect, fn } from 'storybook/test'
import { IntegrityError } from '@/db/integrity'
import preview from '../../../../.storybook/preview'
import { WalletPane } from './wallet-pane'

const meta = preview.meta({
  component: WalletPane,
  args: { mainCurrency: 'TMT', onSave: fn(async () => {}) },
  parameters: { layout: 'padded' },
})

export const New = meta.story()

export const Existing = meta.story({
  args: {
    wallet: { name: 'Home Balance', currency: 'USD', balance: 650_000 },
    canMoveUp: true,
    canMoveDown: true,
  },
})

export const Overdrawn = meta.story({
  args: { wallet: { name: 'Card', currency: 'TMT', balance: -184_050 } },
})

export const RefusedAmount = meta.story({
  args: { wallet: { name: 'Cash', currency: 'TMT', balance: 0 } },
  play: async ({ canvas, userEvent }) => {
    const balance = canvas.getByLabelText('Opening balance')
    await userEvent.clear(balance)
    await userEvent.type(balance, '1,840{Enter}')
    await expect(await canvas.findByText('Use at most 2 decimals.')).toBeVisible()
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
    onSave: () => Promise.reject(new IntegrityError('wallets already has "Cash" in name')),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Cash{Enter}')
    await expect(await canvas.findByText('Another wallet already has this name.')).toBeVisible()
  },
})
