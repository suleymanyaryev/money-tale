import { expect, fn } from 'storybook/test'
import { NameTakenError } from '@/db/integrity'
import preview from '../../../../.storybook/preview'
import type { CategoryRow, TreeRow } from '../logic/category-tree'
import { CategoryPane } from './category-pane'

const food: TreeRow = {
  id: 'food',
  name: 'Food',
  kind: 'expense',
  parent_id: null,
  icon: 'utensils',
  color: 'green',
  archived: 0,
}
const bread: TreeRow = {
  ...food,
  id: 'bread',
  name: 'Bread',
  parent_id: 'food',
  icon: 'croissant',
}
const income: CategoryRow = { ...food, id: 'income', name: 'Income', kind: 'income', color: 'teal' }
const categories: CategoryRow[] = [
  food,
  { ...bread, color: null },
  { ...food, id: 'home', name: 'Home', icon: 'house', color: 'amber' },
  income,
]

const meta = preview.meta({
  component: CategoryPane,
  args: {
    categories,
    kind: 'expense',
    onSave: fn(async () => {}),
    onArchive: fn(),
    onMerge: fn(),
    onDelete: fn(),
  },
  parameters: { layout: 'padded' },
})

export const New = meta.story()

export const NewInAGroup = meta.story({ args: { parentId: 'food' } })

export const ParentWithChildren = meta.story({ args: { category: food } })

export const Child = meta.story({ args: { category: bread, parentName: 'Food' } })

export const Merging = meta.story({
  args: { category: bread, parentName: 'Food' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Merge' }))
    await userEvent.selectOptions(canvas.getByLabelText('Merge into'), 'home')
    await userEvent.click(await canvas.findByRole('button', { name: 'Merge into Home' }))
    await expect(args.onMerge).toHaveBeenCalledWith('home')
  },
})

export const RefusedName = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add category' }))
    await expect(await canvas.findByText('Type a name.')).toBeVisible()
  },
})

export const UsedName = meta.story({
  args: {
    onSave: () =>
      Promise.reject(
        new NameTakenError(
          'An archived category here already has this name. Bring it back or use another.',
        ),
      ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Pets{Enter}')
    await expect(await canvas.findByText(/An archived category here/)).toBeVisible()
  },
})

export const Archived = meta.story({
  args: { category: { ...bread, archived: 1 }, parentName: 'Food', onBringBack: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Bring back' }))
    await expect(args.onBringBack).toHaveBeenCalled()
  },
})
