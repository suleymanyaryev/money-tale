import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { useSearchLine } from '../stores/search-line'
import { SearchLine } from './search-line'

const meta = preview.meta({
  component: SearchLine,
  args: {
    filters: [],
    starting: [],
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
    clear: fn(),
  },
  beforeEach: () => useSearchLine.setState({ draft: '', focus: false }),
  decorators: [
    // With room below for the suggestions.
    (Story) => <div className="min-h-80 w-[330px] bg-sunk p-3.5">{Story()}</div>,
  ],
})

const hint = /^Enter adds/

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

export const WithTheHint = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(hint)).not.toBeVisible()
    await userEvent.click(canvas.getByRole('textbox', { name: 'Search' }))
    await expect(canvas.getByText(hint)).toBeVisible()
  },
})

/** Only the first reason shows, and it wraps when it is longer than the line. */
export const WithTwoUnreadableWords = meta.story({
  play: async ({ canvas, userEvent }) => {
    const words = '/a_category_with_quite_a_long_name_that_no_list_has #gone '
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), words)
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'No category “a category with quite a long name that no list has”.',
    )
    const box = canvas.getByRole('textbox', { name: 'Search' }).closest('search')!
    await expect(box.scrollWidth).toBe(box.clientWidth)
  },
})

export const OnAPhone = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Search' })
    const search = input.closest('search')!
    await userEvent.click(input)
    await expect(canvas.getByText(hint)).not.toBeVisible()
    await expect(search.clientHeight).toBe(input.offsetHeight)
    await userEvent.type(input, '/taksi ')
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
