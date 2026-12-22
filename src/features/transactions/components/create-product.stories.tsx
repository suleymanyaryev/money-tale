import { expect, fn, userEvent } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { CreateProduct } from './create-product'

const meta = preview.meta({
  component: CreateProduct,
  args: {
    name: 'ariel 4kg',
    lists: {
      items: [
        { id: 'powder', name: 'Washing powder' },
        { id: 'machine', name: 'Washing machine' },
      ],
      categories: [],
      wallets: [],
      people: [],
      tags: [],
      events: [],
      shops: [],
      units: [],
    },
    onCreated: fn(),
    onCancel: fn(),
    className: 'w-[640px]',
  },
})

export const AnEmptyItemField = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Item of “ariel 4kg”' })).toHaveFocus()
    await expect(canvas.queryByRole('listbox')).toBeNull()
  },
})

export const WithItemSuggestions = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'wash')
    await expect(canvas.getAllByRole('option')).toHaveLength(3)
    await expect(canvas.getByRole('option', { name: 'Create item “wash”' })).toBeVisible()
  },
})

export const NoItemTyped = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox'), '{Enter}')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Type the item it belongs to.')
  },
})
