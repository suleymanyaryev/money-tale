import { expect, userEvent, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { priceHistoryOf } from '../logic/price-history'
import type { Purchase } from '../logic/purchase'
import { barePurchase } from '../logic/purchase-fixture'
import { PriceChartCard } from './price-chart-card'

const purchase = (date: string, amount: number, extra: Partial<Purchase> = {}): Purchase => ({
  ...barePurchase,
  id: `${date} ${amount}`,
  date,
  amount: -amount,
  unitId: 'l',
  shopName: 'Kamil market',
  productName: 'Pepsi 1.5l',
  ...extra,
})
const chartOf = (...purchases: Purchase[]) => {
  const { points, three } = priceHistoryOf(purchases)
  return { points, three: three! }
}
const prices = [
  800, 1400, 1100, 900, 1150, 1400, 850, 1500, 1150, 900, 1250, 1600, 900, 967, 1300, 1700, 1000,
  1350, 1033, 1300, 1800, 1067,
]
/** Every 24 days or so, up to 12 December 2026. */
const many = prices.map((price, index) => {
  const month = 6 + Math.floor((index * 18) / prices.length)
  const date = `${2025 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}-${String(1 + ((index * 7) % 12)).padStart(2, '0')}`
  return purchase(date, price, { id: String(index) })
})

const chartName = 'The paid price in TMT/l over time, one point per purchase'

/** The chart loads by itself, after the card. */
const chartIsDrawn = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await expect(
    await within(canvasElement).findByRole('application', { name: chartName }),
  ).toBeVisible()
}

const meta = preview.meta({
  component: PriceChartCard,
  args: { ...chartOf(...many), currency: 'TMT', priceUnit: 'TMT/l', today: '2026-12-18' },
  decorators: [
    (Story) => <div className="w-4xl max-w-[calc(100vw-2rem)] bg-page p-1">{Story()}</div>,
  ],
  play: chartIsDrawn,
})

export const ManyPoints = meta.story()

export const OnePoint = meta.story({ args: chartOf(purchase('2026-12-12', 1067)) })

/** The higher one was entered first. */
export const TwoOfOneDay = meta.story({
  args: chartOf(
    purchase('2026-12-10', 1350, { createdAt: '2026-12-10T11:00:00.000Z' }),
    purchase('2026-12-10', 1700, { createdAt: '2026-12-10T10:00:00.000Z' }),
  ),
})

/** Too long to stand beside the marks. The last is the highest too. */
export const LongPrices = meta.story({
  args: chartOf(
    purchase('2026-11-28', 118_450_000),
    purchase('2026-12-04', 120_100_000),
    purchase('2026-12-12', 123_450_000),
  ),
})

/** The longest that stand beside the marks. */
export const PricesOverAThousand = meta.story({
  args: chartOf(purchase('2026-09-12', 115_000), purchase('2026-12-12', 123_450)),
})

/** The highest and the lowest are one line. */
export const OnePriceAlways = meta.story({
  args: chartOf(
    purchase('2026-09-12', 1000),
    purchase('2026-10-20', 1000),
    purchase('2026-12-12', 1000),
  ),
})

/** The arrow keys go from purchase to purchase, also from one to another of the same day. */
export const ByArrowKeys = meta.story({
  args: chartOf(
    purchase('2025-12-01', 800, { shopName: null, productName: null }),
    purchase('2026-12-10', 1700, { createdAt: '2026-12-10T10:00:00.000Z', itemName: 'Cola' }),
    purchase('2026-12-10', 1350, {
      createdAt: '2026-12-10T11:00:00.000Z',
      shopName: 'The shop at the corner of the old bazaar',
    }),
  ),
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole('application', { name: chartName })
    // It never takes the keyboard by itself.
    await expect(chart).not.toHaveFocus()
    await userEvent.tab()
    await expect(chart).toHaveFocus()
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      '1 Dec 2025No shopPrice 8.00 TMT/l',
    )
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('status')).toHaveTextContent(
      '10 DecCola · Kamil market · Pepsi 1.5lPrice 17.00 TMT/l',
    )
    await userEvent.keyboard('{ArrowRight>3/}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Price 13.50 TMT/l')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Price 17.00 TMT/l')
    await userEvent.keyboard('{ArrowRight}')
  },
})
