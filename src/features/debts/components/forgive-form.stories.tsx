import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { ForgiveForm } from './forgive-form'

const category = { parent_id: null, icon: 'tag', color: 'green', archived: 0 } as const

const meta = preview.meta({
  component: ForgiveForm,
  args: {
    balance: { currency: 'TMT', debt: 30_000 },
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    ],
    categories: [
      { ...category, id: 'family', name: 'Family', kind: 'expense' },
      { ...category, id: 'gifts', name: 'Gifts', kind: 'expense', parent_id: 'family' },
      { ...category, id: 'presents', name: 'Presents', kind: 'income' },
    ],
    focusRequest: 1,
    onForgive: fn(async () => {}),
    onCancel: fn(),
  },
  parameters: { layout: 'padded' },
})

export const ThePersonOwes = meta.story()

export const TheUserOwes = meta.story({ args: { balance: { currency: 'USD', debt: -10_000 } } })

export const NoCategoryChosen = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Forgive' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Choose a category.')
  },
})

export const Refused = meta.story({
  args: { onForgive: () => Promise.reject(new IntegrityError('No USD rate on 23 Dec')) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Category'), 'gifts')
    await userEvent.click(canvas.getByRole('button', { name: 'Forgive' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('No USD rate on 23 Dec')
  },
})
