import { convertMinor } from '@/shared/money/money'
import { exactPrice, roundedPrice, type ExactPrice } from '@/shared/quantity/quantity'
import type { CountedPurchase } from './purchase'

export interface PricedPurchase extends CountedPurchase {
  /** What was paid for one comparable unit, in whole minor units of the main currency. */
  price: number
  /** The same, never rounded, to compare it with another. */
  exact: ExactPrice
  /** The same before the discount. Missing when there was none. */
  fullPrice?: number
}

export function pricedPurchase(purchase: CountedPurchase): PricedPurchase {
  const { amount, priceBeforeDiscount, rate } = purchase
  function priceOf(minor: number) {
    const paid = convertMinor(Math.abs(minor), rate)
    return exactPrice(paid, purchase)
  }
  const exact = priceOf(amount)
  return {
    ...purchase,
    price: roundedPrice(exact),
    exact,
    ...(priceBeforeDiscount && { fullPrice: roundedPrice(priceOf(priceBeforeDiscount)) }),
  }
}
