import { expect, fn } from 'storybook/test'
import { NameTakenError } from '@/shared/errors/integrity-error'
import preview from '../../../../.storybook/preview'
import type { ItemRow } from '../logic/item-tree'
import { ItemPane } from './item-pane'
import { pick } from '@/shared/ui/test-pick'

const cheese: ItemRow = { id: 'cheese', name: 'Cheese', parentId: null }
const labneh: ItemRow = { id: 'labneh', name: 'Labneh cheese', parentId: 'cheese' }
const potato: ItemRow = { id: 'potato', name: 'Potato', parentId: null }
const items = [cheese, labneh, potato]

const meta = preview.meta({
  component: ItemPane,
  args: {
    items,
    item: potato,
    uses: { hasTransactions: 0, hasProducts: 0 },
    onSave: fn(async () => {}),
    onOpenPrices: fn(),
    onMerge: fn(),
    onDelete: fn(),
  },
  parameters: { layout: 'padded' },
})

export const TopLevel = meta.story()

export const New = meta.story({ args: { item: undefined, newParent: 'cheese' } })

export const NewOnAPhone = meta.story({
  args: { item: undefined, newParent: undefined },
  globals: { viewport: { value: 'mobile1' } },
})

export const NewNameTaken = meta.story({
  args: {
    item: undefined,
    onSave: fn(() => Promise.reject(new NameTakenError('A product already has this name.'))),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Pepsi')
    const add = canvas.getByRole('button', { name: 'Add item' })
    add.focus()
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText('A product already has this name.')).toBeVisible()
    await expect(add).toHaveFocus()
  },
})

export const Used = meta.story({ args: { uses: { hasTransactions: 1, hasProducts: 1 } } })

export const Child = meta.story({ args: { item: labneh } })

export const ParentWithChildren = meta.story({ args: { item: cheese } })

export const Merging = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Merge' }))
    await pick(userEvent, canvas.getByLabelText('Merge into'), 'Cheese / Labneh cheese')
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Merge into Cheese / Labneh cheese' }),
    )
    await expect(args.onMerge).toHaveBeenCalledWith('labneh')
  },
})

export const NameTaken = meta.story({
  args: {
    onSave: fn(() => Promise.reject(new NameTakenError('Another item already has this name.'))),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 's')
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(await canvas.findByText('Another item already has this name.')).toBeVisible()
  },
})
