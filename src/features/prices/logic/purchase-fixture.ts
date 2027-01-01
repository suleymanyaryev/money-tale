import type { Purchase } from './purchase'

/** One bought with a quantity of 1 and nothing else, for tests and stories to build on. */
export const barePurchase: Purchase = {
  id: 'purchase',
  date: '2026-12-10',
  createdAt: '2026-12-10T12:00:00.000Z',
  walletId: 'cash',
  amount: -1000,
  rate: 1,
  priceBeforeDiscount: null,
  quantity: 1000,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  itemId: 'cola',
  productId: null,
  productName: null,
  shopId: null,
  shopName: null,
}
