import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { row } from './story-fixtures'
import { TopRow } from './top-row'

const inTmt = [row('a', { amount: -4000 }), row('b', { amount: -6000 })]
const withDollars = [...inTmt, row('c', { amount: -500, walletId: 'dollars' })]

const meta = preview.meta({
  component: TopRow,
  args: {
    wallets: [
      { id: 'cash', name: 'Home balance', currency: 'TMT' },
      { id: 'dollars', name: 'Dollars', currency: 'USD' },
    ],
    date: '2026-12-24',
    walletId: 'cash',
    rows: [],
  },
  decorators: [
    (Story) => (
      <div className="w-[52rem] bg-page">
        <Story />
      </div>
    ),
  ],
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Home balance')).toBeVisible()
    await expect(canvas.getByText('0 entered · 0.00 TMT out')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Previous day' })).toHaveAttribute(
      'title',
      expect.stringMatching(/^Previous day \(.+ \[\)$/),
    )
  },
})

export const WithATotal = meta.story({
  args: { rows: inTmt },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 entered · 100.00 TMT out')).toBeVisible()
  },
})

export const WithAnotherCurrency = meta.story({
  args: { rows: withDollars },
  play: async ({ canvas }) => {
    const total = canvas.getByText('3 entered · 100.00 TMT out · 1 in another currency')
    const date = canvas.getByRole('button', { name: /^Date for all/ })
    await expect(total.getBoundingClientRect().top).toBeLessThan(
      date.getBoundingClientRect().bottom,
    )
  },
})

export const Narrow = meta.story({
  args: { rows: withDollars },
  decorators: [
    (Story) => (
      <div className="w-90 bg-page">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/1 in another currency$/)).toBeVisible()
    const clear = canvas.getByRole('button', { name: /^Clear/ })
    const date = canvas.getByRole('button', { name: /^Date for all/ })
    await expect(clear.getBoundingClientRect().top).toBeGreaterThan(
      date.getBoundingClientRect().bottom,
    )
    await expect(canvasElement.scrollWidth).toBe(canvasElement.clientWidth)
  },
})
