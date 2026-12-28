import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { ForgiveForm } from './forgive-form'
import { pick } from '@/shared/ui/test-pick'

const category = { parent_id: null, icon: 'tag', color: 'green', archived: 0 } as const

const meta = preview.meta({
  component: ForgiveForm,
  args: {
    balance: { currency: 'TMT', debt: 30_000 },
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0, balance: 124_000 },
      { id: 'card', name: 'Card', currency: 'TMT', archived: 0, balance: -3500 },
    ],
    categories: [
      { ...category, id: 'family', name: 'Family', kind: 'expense' },
      { ...category, id: 'gifts', name: 'Gifts', kind: 'expense', parent_id: 'family' },
      { ...category, id: 'presents', name: 'Presents', kind: 'income' },
    ],
    onForgive: fn(async () => {}),
    onCancel: fn(),
  },
  parameters: { layout: 'padded' },
})

export const ThePersonOwes = meta.story()

export const TheUserOwes = meta.story({
  args: {
    balance: { currency: 'USD', debt: -10_000 },
    wallets: [{ id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0, balance: 30_000 }],
  },
})

export const NoCategoryChosen = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Forgive' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Choose a category.')
    await expect(canvas.getByLabelText('Category')).toHaveAttribute('aria-invalid', 'true')
  },
})

export const Refused = meta.story({
  args: {
    // Refused after a moment, as a real write is: by then a `disabled` button has lost the keyboard.
    onForgive: async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
      throw new IntegrityError('No USD rate on 23 Dec')
    },
  },
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByLabelText('Category'), 'Family / Gifts')
    const forgive = canvas.getByRole('button', { name: 'Forgive' })
    forgive.focus()
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('No USD rate on 23 Dec')
    await expect(forgive).toHaveFocus()
  },
})
