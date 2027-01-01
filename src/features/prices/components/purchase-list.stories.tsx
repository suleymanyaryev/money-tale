import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { priceHistoryOf } from '../logic/price-history'
import type { Purchase } from '../logic/purchase'
import { barePurchase } from '../logic/purchase-fixture'
import { PurchaseList } from './purchase-list'

const purchase = (day: number, extra: Partial<Purchase>): Purchase => ({
  ...barePurchase,
  id: `day-${day}`,
  date: `2026-12-${String(day).padStart(2, '0')}`,
  unitId: 'bottle',
  sizeQuantity: 500,
  sizeUnitId: 'l',
  ...extra,
})
const plain = purchase(18, {
  amount: -2000,
  quantity: 4000,
  shopName: 'Kamil market',
  productName: 'Pepsi 0.5l',
})
const discounted = purchase(12, {
  amount: -1300,
  priceBeforeDiscount: -1400,
  sizeQuantity: 1000,
  shopName: 'Ak gaya',
  productName: 'Coca-Cola 1l',
})
const bare = purchase(9, { amount: -1_234_500, quantity: 12_000 })
const long = purchase(2, {
  date: '2025-12-02',
  amount: -900,
  priceBeforeDiscount: -1200,
  shopName: 'The shop at the corner of the old bazaar',
  productName: 'Pepsi with lemon and no sugar 0.5l',
})

const meta = preview.meta({
  component: PurchaseList,
  args: {
    history: priceHistoryOf([plain]),
    units: ['bottle', 'l'].map((name) => ({ id: name, name })),
    currency: 'TMT',
    today: '2026-12-18',
    onOpen: fn(),
  },
  decorators: [
    (Story) => <div className="w-3xl max-w-[calc(100vw-2rem)] bg-page p-2">{Story()}</div>,
  ],
})

/** It has all three tags. */
export const OnePurchase = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button'))
    await expect(args.onOpen).toHaveBeenCalledOnce()
  },
})

export const Discounted = meta.story({ args: { history: priceHistoryOf([discounted]) } })

export const NoShopAndNoProduct = meta.story({ args: { history: priceHistoryOf([bare]) } })

/** The first is the last and the lowest, the third is the highest. */
export const Several = meta.story({
  args: { history: priceHistoryOf([plain, discounted, bare, long]) },
  play: async ({ canvas }) => {
    const rows = canvas.getAllByRole('button')
    await expect(rows[0]).toHaveAccessibleName(/^18 Dec Kamil market · Pepsi 0.5l last lowest x4/)
    await expect(rows[1]).not.toHaveAccessibleName(/last|lowest|highest/)
    await expect(rows[2]).toHaveAccessibleName(/^9 Dec No shop highest x12/)
  },
})

const onAParentsPage = {
  history: priceHistoryOf([
    { ...plain, itemName: 'Cola' },
    { ...bare, itemName: 'Beverage' },
    { ...long, itemName: 'Fizzy drinks with no sugar' },
  ]),
}

export const OnAParentsPage = meta.story({ args: onAParentsPage })

export const OnAParentsPageOnAPhone = meta.story({
  args: onAParentsPage,
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list')
    await expect(list.scrollWidth).toBe(list.clientWidth)
  },
})

export const OnAPhone = meta.story({
  args: Several.input.args,
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list')
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(canvas.getAllByRole('button')[0]).toHaveAccessibleName(/^18 Dec last lowest Kamil/)
  },
})
