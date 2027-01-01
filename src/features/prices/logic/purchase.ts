import type { Quantity, QuantityOrNone } from '@/shared/quantity/quantity'

/** A purchase as it is read. */
export interface Purchase extends QuantityOrNone {
  id: string
  date: string
  createdAt: string
  walletId: string
  /** Minor units of the wallet's currency, below zero. */
  amount: number
  /** To the main currency. */
  rate: number
  /** Below zero too. */
  priceBeforeDiscount: number | null
  itemId: string
  /** Only on the page of a parent, whose rows are of several items. */
  itemName?: string
  productId: string | null
  productName: string | null
  shopId: string | null
  shopName: string | null
}

export type CountedPurchase = Purchase & Quantity

export const hasQuantity = (purchase: Purchase): purchase is CountedPurchase =>
  purchase.quantity !== null

/** By date, then by time of entry. */
export const byNewest = (a: Purchase, b: Purchase) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
