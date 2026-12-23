import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { MatchesTotal } from './matches-total'

const meta = preview.meta({
  component: MatchesTotal,
  args: { count: 42, inflow: 1_250_000, outflow: -348_550, net: 901_450, currency: 'TMT' },
  decorators: [(Story) => <div className="w-[330px] bg-sunk p-3.5">{Story()}</div>],
})

export const InTheMainCurrency = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('42 matches')).toBeVisible()
    await expect(canvas.getByText('Net, TMT')).toBeVisible()
  },
})

export const OneMatchOfOneWallet = meta.story({
  args: { count: 1, inflow: 0, outflow: -10_100, net: -10_100, currency: 'USD' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 match')).toBeVisible()
  },
})

export const RefundsAboveTheSpending = meta.story({
  args: { count: 2, inflow: 0, outflow: 1200, net: 1200 },
})

export const LargeSums = meta.story({
  args: { count: 20_000, inflow: 123_456_789, outflow: -98_765_432, net: 24_691_357 },
})

export const NothingMatches = meta.story({
  args: { count: 0, inflow: 0, outflow: 0, net: 0 },
})
