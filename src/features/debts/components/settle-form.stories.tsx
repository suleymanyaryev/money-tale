import { fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { SettleForm } from './settle-form'

const meta = preview.meta({
  component: SettleForm,
  args: {
    name: 'Ali',
    balance: { currency: 'TMT', debt: 30_000 },
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0, balance: 124_000 },
      { id: 'card', name: 'Card', currency: 'TMT', archived: 0, balance: -3500 },
    ],
    onSettle: fn(),
    onCancel: fn(),
  },
  parameters: { layout: 'padded' },
})

export const ThePersonOwes = meta.story()

export const TheUserOwes = meta.story({
  args: {
    name: 'Merdan',
    balance: { currency: 'USD', debt: -10_000 },
    wallets: [{ id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0, balance: 30_000 }],
  },
})

export const AnAmountOfZero = meta.story({
  play: async ({ canvas, userEvent }) => {
    const amount = canvas.getByLabelText('Amount, TMT')
    await userEvent.clear(amount)
    await userEvent.type(amount, '0{Enter}')
    await canvas.findByText('Type an amount above zero.')
  },
})
