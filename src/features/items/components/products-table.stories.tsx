import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { closeNewProduct } from '../utils/new-product'
import { ProductsTable } from './products-table'

const powder = { id: 'powder', name: 'Washing powder', parentId: null }
const soap = { id: 'soap', name: 'Soap', parentId: null }
const none = { unitId: null, sizeQuantity: null, sizeUnitId: null }

const meta = preview.meta({
  component: ProductsTable,
  args: {
    item: powder,
    items: [powder, soap, { id: 'dish', name: 'Dish soap', parentId: null }],
    products: [
      { id: 'ariel', name: 'Ariel 4kg', itemId: 'powder', ...none, uses: 0 },
      {
        id: 'persil',
        name: 'Persil 3kg',
        itemId: 'powder',
        unitId: 'pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
        uses: 4,
      },
      { id: 'dove', name: 'Dove', itemId: 'soap', ...none, uses: 1 },
    ],
    units: [
      { id: 'kg', name: 'kg' },
      { id: 'pack', name: 'pack' },
    ],
    onAdd: fn(() => Promise.resolve({ id: 'new' })),
    onSave: fn(() => Promise.resolve(undefined)),
    onMove: fn(),
    onMerge: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <div className="min-h-80 max-w-3xl">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'padded' },
  beforeEach: closeNewProduct,
})

export const Filled = meta.story()

export const AtPhoneWidth = meta.story({
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
})

export const Empty = meta.story({ args: { products: [] } })

export const NewRow = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New product' }))
    await expect(canvas.getByRole('textbox', { name: 'Name of the new product' })).toHaveFocus()
  },
})

export const NewRowAtPhoneWidth = NewRow.extend({
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
})

export const NewRowAlone = NewRow.extend({ args: { products: [] } })

export const NewRowAloneAtPhoneWidth = NewRowAtPhoneWidth.extend({ args: { products: [] } })

export const NewRowRefused = meta.story({
  args: { onAdd: fn(() => Promise.resolve({ refusal: 'An item already has this name.' })) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'New product' }))
    await userEvent.keyboard('Soap{Enter}')
    await expect(await canvas.findByRole('alert')).toBeVisible()
  },
})

export const ARefusedName = meta.story({
  args: { onSave: fn(() => Promise.resolve('Another product already has this name.')) },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByRole('textbox', { name: 'Name of Ariel 4kg' })
    await userEvent.clear(name)
    await userEvent.type(name, 'persil 3kg')
    await userEvent.tab()
    await expect(await canvas.findByRole('alert')).toBeVisible()
    await expect(name).toHaveValue('persil 3kg')
  },
})

export const AnUnknownUnit = meta.story({
  play: async ({ canvas, userEvent }) => {
    const usual = canvas.getByRole('textbox', { name: 'Usual unit and size of Ariel 4kg' })
    await userEvent.type(usual, 'bottle (0.5 kg){Enter}')
    await expect(await canvas.findByRole('button', { name: 'Create unit “bottle”' })).toBeVisible()
    await expect(canvas.getByRole('alert')).toHaveTextContent('no unit')
  },
})

export const AnUnknownUnitAtPhoneWidth = AnUnknownUnit.extend({
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
})

export const Moving = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Move Persil 3kg' }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Move “Persil 3kg” to' }), 'so')
    await expect(canvas.getByRole('option', { name: 'Soap', selected: true })).toBeVisible()
  },
})

export const Merging = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Merge Ariel 4kg' }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Merge “Ariel 4kg” into' }), 'e')
    await expect(canvas.getAllByRole('option')).toHaveLength(2)
  },
})
