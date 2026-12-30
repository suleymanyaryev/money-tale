import type { ReportRow } from './report'

/** A transaction with nothing but its date, wallet and amount, for tests to build on. */
export const bareRow: ReportRow = {
  id: 'row',
  date: '2026-12-10',
  amount: -100,
  rate: 1,
  walletId: 'cash',
  currency: 'TMT',
  note: null,
  categoryId: null,
  kind: null,
  name: null,
  icon: null,
  color: null,
  parentId: null,
  parentName: null,
  parentIcon: null,
  itemId: null,
  itemName: null,
  parentItemId: null,
  parentItemName: null,
  shopId: null,
  shopName: null,
}
