import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import { useChosenPerson } from '../stores/chosen-person'
import { DebtsOverview } from './debts-overview'

const meta = preview.meta({
  component: DebtsOverview,
  args: {
    mainCurrency: 'TMT',
    people: [
      { id: 'ali', name: 'Ali', balances: [{ currency: 'TMT', debt: 30_000 }] },
      {
        id: 'guests',
        name: 'Guests',
        balances: [
          { currency: 'TMT', debt: 5000 },
          { currency: 'USD', debt: -2000 },
        ],
      },
      { id: 'merdan', name: 'Merdan', balances: [{ currency: 'USD', debt: -10_000 }] },
    ],
    totals: { owedToYou: 35_000, owedByYou: 234_000, missing: [] },
  },
  beforeEach: () => useChosenPerson.setState({ chosen: 'ali' }),
  decorators: [(Story) => <div className="w-90">{Story()}</div>, withRouter],
})

export const PeopleWithDebts = meta.story()

export const ACurrencyWithNoRate = meta.story({
  args: { totals: { owedToYou: 35_000, owedByYou: 0, missing: ['USD'] } },
})

export const NoDebts = meta.story({
  args: { people: [], totals: { owedToYou: 0, owedByYou: 0, missing: [] } },
})
