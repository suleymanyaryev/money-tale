import { expect, fn, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { SuggestionPopover } from './suggestion-popover'

const meta = preview.meta({
  component: SuggestionPopover,
  args: {
    suggestions: [{ name: 'Potato' }, { name: 'Sweet potato' }, { name: 'pot', create: 'item' }],
    highlight: 0,
    onPick: fn(),
    className: 'w-96',
  },
})

export const OnePlainList = meta.story({
  args: { suggestions: [{ name: 'Taxi' }, { name: 'Taxi night' }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'Taxi', selected: true })).toBeVisible()
  },
})

export const WithCreate = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('option').at(-1)).toHaveTextContent('Create item “pot”')
  },
})

export const CreateChosenByArrows = meta.story({ args: { highlight: 2 } })

export const OnlyCreate = meta.story({
  args: { suggestions: [{ name: 'mango', create: 'item' }], highlight: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'Create item “mango”' })).toBeVisible()
  },
})

export const ThreeGroups = meta.story({
  args: {
    suggestions: [
      { group: 'Products', name: 'Persil 3kg', of: 'Washing powder', usual: 'pack (3 kg)' },
      { group: 'Products', name: 'Ariel powder', of: 'Washing powder' },
      { group: 'Items', name: 'Washing powder', usual: 'pack' },
      { group: 'Create', name: 'p', create: 'item' },
      { group: 'Create', name: 'p', create: 'product' },
    ],
  },
  play: async ({ canvas }) => {
    const products = within(canvas.getByRole('group', { name: 'Products' }))
    await expect(products.getAllByRole('option')).toHaveLength(2)
    await expect(canvas.getByRole('option', { selected: true })).toHaveTextContent(
      'Persil 3kg Washing powder pack (3 kg)',
    )
    const create = within(canvas.getByRole('group', { name: 'Create' }))
    await expect(create.getByRole('option', { name: 'Create product “p” of …' })).toBeVisible()
  },
})

export const MoreRowsThanFit = meta.story({
  args: {
    suggestions: Array.from({ length: 20 }, (_, at) => ({ name: `Potato ${at + 1}` })),
    highlight: 19,
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('listbox', { name: 'Suggestions' })
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight)
    const chosen = canvas.getByRole('option', { selected: true }).getBoundingClientRect()
    await expect(chosen.bottom).toBeLessThanOrEqual(list.getBoundingClientRect().bottom)
  },
})
