import { expect, mocked, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { changeMany } from '@/db/many-transactions'
import { ChangeForm } from './change-form'
import { pick } from '@/shared/ui/test-pick'

const single = (id: string) => ({ id, transferId: null })
const part = (id: string) => ({ id, transferId: 'exchange' })

const category = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  kind: 'expense' as const,
  parent_id: null,
  archived: 0,
  ...extra,
})

const meta = preview.meta({
  component: ChangeForm,
  args: {
    rows: [single('taxi'), single('tea'), single('lent'), single('lent-more'), part('out')],
    lists: {
      category: [
        category('taxi', 'Taxi'),
        category('food', 'Food & beverage'),
        category('other', 'Other'),
        category('other-food', 'Other', { parent_id: 'food' }),
        category('gym', 'Gym', { archived: 1 }),
        category('transfer', 'Transfer'),
      ],
      wallet: [{ id: 'cash', name: 'Cash', archived: 0 }],
      item: [{ id: 'tea', name: 'Tea' }],
      person: [{ id: 'son', name: 'Son' }],
      tag: [{ id: 'home-ag', name: 'home-ag' }],
      event: [{ id: 'trip', name: 'Trip' }],
      shop: [{ id: 'bazaar', name: 'Bazaar' }],
    },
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
    await expect(within(canvas.getByRole('listbox')).getAllByRole('option')).toHaveLength(4)
  },
})

export const TwoOfOneName = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), 'other')
    const options = within(canvas.getByRole('listbox')).getAllByRole('option')
    await expect(options[0]).toHaveTextContent('Other (expense)')
    await expect(options[1]).toHaveTextContent('Other (Food & beverage, expense)')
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
    await expect(canvas.getByRole('button', { name: 'Deselect those' })).toBeVisible()
  },
})

export const CanBeEmptied = meta.story({
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Field' }), 'Item')
    await expect(canvas.getByRole('textbox', { name: 'Item' })).toHaveValue('')
    await expect(canvas.getByRole('button', { name: 'Empty the item' })).toBeEnabled()
  },
})

export const ADate = meta.story({
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Field' }), 'Date')
    await expect(canvas.getByLabelText('Date')).toBeVisible()
  },
})

export const NoRealDate = meta.story({
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Field' }), 'Date')
    await userEvent.type(canvas.getByLabelText('Date'), '2026-12-32{Enter}')
    await expect(canvas.getByText('Type a date, such as 2026-12-18.')).toBeVisible()
  },
})

export const UnreadablePeriod = meta.story({
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Field' }), 'Period')
    await userEvent.type(canvas.getByRole('textbox', { name: 'Period' }), '2026-13{Enter}')
    await expect(canvas.getByText(/There is no month 2026-13/)).toBeVisible()
  },
})

export const TheMark = meta.story({
  play: async ({ canvas, userEvent }) => {
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Field' }), 'To finish')
    await pick(userEvent, canvas.getByRole('combobox', { name: 'To finish' }), 'Yes')
    await expect(canvas.getByRole('button', { name: 'Change 5' })).toBeEnabled()
  },
})
