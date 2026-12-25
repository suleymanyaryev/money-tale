import type { GridRow } from '../logic/cell-value'
import type { Purchase } from '../logic/last-price'
import type { RateList } from '@/shared/money/list-rate'

export const units = [
  { id: 'kg', name: 'kg' },
  { id: 'unit-pack', name: 'pack' },
  { id: 'unit-item', name: 'item' },
]

export const products = [
  {
    id: 'persil',
    name: 'Persil 3kg',
    itemId: 'powder',
    unitId: 'unit-pack',
    sizeQuantity: 3000,
    sizeUnitId: 'kg',
  },
]

export const rates: RateList = {
  main: 'TMT',
  entries: [{ currency: 'USD', rate: 19.2, startDate: '2026-12-01' }],
}

/** A kilogram for 9.20, at Ak gaya. */
export const bought = (extra: Partial<Purchase> & { itemId?: string } = {}) => ({
  itemId: 'ride',
  productId: null,
  amount: -920,
  currency: 'TMT' as const,
  quantity: 1000,
  unitId: 'kg',
  sizeQuantity: null,
  sizeUnitId: null,
  shopId: 'ak-gaya',
  date: '2026-12-12',
  createdAt: '2026-12-12T10:00:00.000Z',
  ...extra,
})

/** A saved taxi ride for 20.00. */
export const row = (id: string, extra: Partial<GridRow>): GridRow => ({
  id,
  saved: true,
  date: '2026-12-18',
  itemId: 'ride',
  productId: null,
  amount: -2000,
  categoryId: 'taxi',
  walletId: 'cash',
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: 'airport',
  toFinish: false,
  priceBeforeDiscount: null,
  refund: false,
  rate: 1,
  rateTyped: false,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  ...extra,
})
