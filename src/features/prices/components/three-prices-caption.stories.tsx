import preview from '../../../../.storybook/preview'
import { priceHistoryOf } from '../logic/price-history'
import type { Purchase } from '../logic/purchase'
import { barePurchase } from '../logic/purchase-fixture'
import { ThreePricesCaption } from './three-prices-caption'

const last: Purchase = {
  ...barePurchase,
  id: 'last',
  date: '2026-12-12',
  amount: -1067,
  unitId: 'l',
  shopName: 'Kamil market',
  productName: 'Pepsi 1.5l',
}
const lowest: Purchase = { ...last, id: 'lowest', date: '2025-08-30', amount: -800, shopName: null }
const highest: Purchase = {
  ...last,
  id: 'highest',
  date: '2026-11-14',
  amount: -1800,
  shopName: 'The shop at the corner of the old bazaar',
  productName: 'Pepsi with lemon and no sugar 0.5l',
}

const meta = preview.meta({
  component: ThreePricesCaption,
  args: {
    three: priceHistoryOf([last, lowest, highest]).three!,
    currency: 'TMT',
    priceUnit: 'TMT/l',
    today: '2026-12-18',
  },
  decorators: [
    (Story) => <div className="w-3xl max-w-[calc(100vw-2rem)] bg-surface">{Story()}</div>,
  ],
})

export const Three = meta.story()

export const OfOnePurchase = meta.story({
  args: { three: priceHistoryOf([{ ...last, productName: null }]).three! },
})

/** Each names its item. */
export const OfAParent = meta.story({
  args: {
    three: priceHistoryOf([
      { ...last, itemName: 'Cola' },
      { ...lowest, itemName: 'Beverage' },
      { ...highest, itemName: 'Fizzy drinks with no sugar' },
    ]).three!,
  },
})

export const OnAPhone = meta.story({ globals: { viewport: { value: 'mobile1' } } })
