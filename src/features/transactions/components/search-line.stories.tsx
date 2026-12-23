import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { useSearchLine } from '../stores/search-line'
import { SearchLine } from './search-line'

const meta = preview.meta({
  component: SearchLine,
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
  },
  beforeEach: () => useSearchLine.setState({ draft: '', focus: false }),
  decorators: [
    // With room below for the suggestions.
    (Story) => <div className="min-h-80 w-[330px] bg-sunk p-3.5">{Story()}</div>,
  ],
})

const chips = {
  filters: [
    { field: 'text', value: 'half price' },
    { field: 'category', value: 'food' },
    { field: 'tag', value: 'home-ag' },
    { field: 'item', value: 'powder' },
    { field: 'event', value: 'ramadan' },
  ],
} as const

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Search' })).toBeVisible()
    await expect(canvas.queryByRole('list', { name: 'Filters' })).toBeNull()
  },
})

export const WithChips = meta.story({
  args: { filters: [...chips.filters] },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5)
  },
})

export const WithSuggestions = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), 'door /t')
    await expect(canvas.getByRole('option', { name: 'Taxi', selected: true })).toBeVisible()
  },
})

export const WithAnUnreadableWord = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), '/taksi ')
    await expect(canvas.getByText('No category “taksi”.')).toBeVisible()
  },
})

export const WithAFocusedChip = meta.story({
  args: { filters: [...chips.filters] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), '{ArrowLeft}')
    await expect(canvas.getByRole('button', { name: 'Remove ^Ramadan 2026' })).toHaveFocus()
  },
})
