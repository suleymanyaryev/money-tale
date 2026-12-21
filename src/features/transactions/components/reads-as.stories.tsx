import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { readQuickLine } from '../logic/quick-line'
import { ReadsAs } from './reads-as'

const categories = [
  { id: 'taxi', name: 'Taxi' },
  { id: 'salary', name: 'Salary' },
]
const items = [{ id: 'potato', name: 'Potato' }]
const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'my-son', name: 'My son' },
]
const wallets = [
  { id: 'cash', name: 'Cash', currency: 'TMT' as const },
  { id: 'card', name: 'Card', currency: 'TMT' as const },
]

const args = (text: string) => ({
  text,
  categories,
  wallets,
  items,
  people,
  reading: readQuickLine({
    text,
    categories,
    wallets,
    items,
    people,
    lastCategories: { potato: 'taxi' },
    date: '2026-12-18',
    walletId: 'cash',
    today: '2026-12-18',
  }),
})

const meta = preview.meta({
  component: ReadsAs,
  args: args(''),
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
})

export const Empty = meta.story()

export const Read = meta.story({
  args: args('/taxi 20+15 $card date:12-17 ; at the door'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const FilledFromTheItem = meta.story({
  args: args('potato 11.64'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('last with Potato')).toBeVisible()
  },
})

export const NoCategory = meta.story({
  args: args('20'),
})

export const WithPeople = meta.story({
  args: args('@wife @my_son chocolate 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife @My_son')).toBeVisible()
  },
})

export const APersonTypedTwice = meta.story({
  args: args('@wife @Wife 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife twice, kept once')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const Unreadable = meta.story({
  args: args('mango 20 @ali'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('mango')).toBeVisible()
    await expect(canvas.getByText(/No person “ali”. Pick one, or choose Create/)).toBeVisible()
  },
})
