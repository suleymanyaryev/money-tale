import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { AdvancedSearch } from './advanced-search'

const meta = preview.meta({
  component: AdvancedSearch,
  args: {
    filters: [],
    lists: {
      category: [
        { id: 'taxi', name: 'Taxi', kind: 'expense', parent_id: null },
        { id: 'food', name: 'Food & beverage', kind: 'expense', parent_id: null },
        { id: 'transfer', name: 'Transfer', kind: null, parent_id: null },
      ],
      item: [{ id: 'powder', name: 'Washing powder' }],
      person: [{ id: 'wife', name: 'Wife' }],
      tag: [{ id: 'home-ag', name: 'home-ag' }],
      event: [{ id: 'ramadan', name: 'Ramadan 2026' }],
      shop: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      wallet: [{ id: 'cash', name: 'Cash TMT' }],
    },
    edit: fn(),
    onClear: fn(),
  },
  decorators: [(Story) => <div className="bg-page p-5">{Story()}</div>],
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Text' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /^Remove / })).toBeNull()
  },
})

export const Filled = meta.story({
  args: {
    filters: [
      { field: 'text', value: 'half price' },
      { field: 'category', value: 'food' },
      { field: 'category', value: 'taxi' },
      { field: 'tag', value: 'home-ag' },
      { field: 'from', value: '2026-10' },
      { field: 'min', value: '50' },
      { field: 'max', value: '100' },
      { field: 'period', value: '2026-06..2026-11' },
      { field: 'finish', value: 'yes' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Remove / })).toHaveLength(4)
    await expect(canvas.getByRole('textbox', { name: 'Period' })).toHaveValue('2026-06..2026-11')
    await expect(canvas.getByRole('checkbox')).toBeChecked()
  },
})

export const WithSuggestions = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), '{ArrowDown}')
    await expect(canvas.getAllByRole('option')).toHaveLength(3)
  },
})

export const WithAFocusedChip = meta.story({
  args: { filters: [{ field: 'category', value: 'food' }] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), '{Escape}{ArrowLeft}')
    await expect(canvas.getByRole('button', { name: 'Remove Food & beverage' })).toHaveFocus()
  },
})

export const WithRefusedValues = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Date from' }), '2026-02-30{Enter}')
    await expect(canvas.getByText(/^Type a real day or month/)).toBeVisible()
    await userEvent.type(canvas.getByRole('textbox', { name: 'Category' }), 'taksi')
    await expect(canvas.getByText('No category “taksi”.')).toBeVisible()
  },
})
