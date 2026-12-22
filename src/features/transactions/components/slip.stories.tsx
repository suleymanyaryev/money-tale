import { expect, userEvent } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { headerRowId } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { Slip } from './slip'

const meta = preview.meta({
  component: Slip,
  args: {
    receipt: { id: null, date: '2026-12-18', walletId: 'cash', shopId: null },
    today: '2026-12-21',
    wallets: [
      { id: 'cash', name: 'Home balance', currency: 'TMT', archived: 0 },
      { id: 'card', name: 'Card', currency: 'TMT', archived: 0 },
    ],
    names: {
      people: [],
      tags: [],
      events: [],
      shops: [
        { id: 'ak-gaya', name: 'Ak gaya' },
        { id: 'bereket', name: 'Bereket bazaar' },
      ],
    },
  },
  beforeEach: () => {
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="grid h-[420px] w-[250px]">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Shop' })).toHaveValue('')
    await expect(canvas.getByRole('textbox', { name: 'Wallet' })).toHaveValue('Home balance')
  },
})

export const Filled = meta.story({
  args: { receipt: { id: 'r1', date: '2026-12-18', walletId: 'card', shopId: 'ak-gaya' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Shop' })).toHaveValue('Ak gaya')
  },
})

export const ARefusedValue = meta.story({
  beforeEach: () => {
    useGrid.setState({
      rejected: {
        [`${headerRowId}:date`]: {
          text: '13-45',
          reason: 'Type a real day, such as 12-18 or 2026-12-18.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Date' })).toHaveValue('13-45')
    await expect(canvas.getByRole('status')).toHaveTextContent('Not kept. Type a real day')
  },
})

export const EditingTheShop = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Shop' }))
    const input = canvas.getByRole('textbox', { name: 'Edit shop name' })
    await expect(input).toHaveFocus()
    await userEvent.type(input, 'ak')
    await expect(canvas.getByRole('option', { name: 'Ak gaya' })).toBeVisible()
  },
})
