import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import { DebtTotalsLink } from './debt-totals-link'

const meta = preview.meta({
  component: DebtTotalsLink,
  args: { mainCurrency: 'TMT' },
  decorators: [(Story) => <div className="w-90 bg-sunk p-3.5">{Story()}</div>, withRouter],
})

export const BothWays = meta.story({
  args: { totals: { owedToYou: 35_000, owedByYou: 234_000, missing: [] } },
})

export const OnlyOwedToYou = meta.story({
  args: { totals: { owedToYou: 35_000, owedByYou: 0, missing: [] } },
})

export const ACurrencyWithNoRate = meta.story({
  args: { totals: { owedToYou: 35_000, owedByYou: 0, missing: ['USD'] } },
})
