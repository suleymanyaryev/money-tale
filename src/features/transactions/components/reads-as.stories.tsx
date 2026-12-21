import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { readQuickLine } from '../logic/quick-line'
import { ReadsAs } from './reads-as'

const categories = [
  { id: 'taxi', name: 'Taxi' },
  { id: 'salary', name: 'Salary' },
]
const wallets = [
  { id: 'cash', name: 'Cash', currency: 'TMT' as const },
  { id: 'card', name: 'Card', currency: 'TMT' as const },
]

const args = (text: string) => ({
  text,
  categories,
  wallets,
  reading: readQuickLine({
    text,
    categories,
    wallets,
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

export const NoCategory = meta.story({
  args: args('20'),
})

export const Unreadable = meta.story({
  args: args('potato 20 @wife'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('potato')).toBeVisible()
    await expect(canvas.getByText(/People come in milestone 5/)).toBeVisible()
  },
})
