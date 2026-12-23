import { expect, mocked } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { changeMany } from '@/db/many-transactions'
import { ChangeForm } from './change-form'

const single = (id: string) => ({ id, transferId: null })
const part = (id: string) => ({ id, transferId: 'exchange' })

const meta = preview.meta({
  component: ChangeForm,
  args: {
    rows: [single('taxi'), single('tea'), single('lent'), single('lent-more'), part('out')],
    categories: [
      { id: 'taxi', name: 'Taxi', archived: 0 },
      { id: 'food', name: 'Food & beverage', archived: 0 },
      { id: 'gym', name: 'Gym', archived: 1 },
      { id: 'transfer', name: 'Transfer', archived: 0 },
    ],
  },
  decorators: [(Story) => <div className="w-96 bg-page p-5">{Story()}</div>],
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Change 5' })).toBeDisabled()
  },
})

export const WithSuggestions = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), '{ArrowDown}')
    await expect(canvas.getAllByRole('option')).toHaveLength(2)
  },
})

export const Ready = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), 'fo{Enter}')
    await expect(canvas.getByRole('textbox')).toHaveValue('Food & beverage')
    await expect(canvas.getByRole('button', { name: 'Change 5' })).toBeEnabled()
  },
})

export const UnknownName = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), 'taksi')
    await expect(canvas.getByText('No category “taksi”.')).toBeVisible()
  },
})

export const Refused = meta.story({
  beforeEach: () => {
    const debt = 'A debt transaction stays in Debt. Delete it and type a new line.'
    mocked(changeMany).mockResolvedValue({
      changed: [],
      refusals: [
        { id: 'lent', reason: debt },
        { id: 'lent-more', reason: debt },
        { id: 'out', reason: 'A transfer has no category to change.' },
      ],
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), 'fo{Enter}{Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('3 of 5 cannot take this')
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
    await expect(canvas.getByRole('button', { name: 'Deselect those 3' })).toBeVisible()
  },
})
