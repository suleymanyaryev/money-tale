import { takePercentOff } from './percent-off'

/** `percent` is the number as typed, with a decimal point. */
export type Discount =
  { percent: string; paidTotal?: undefined } | { paidTotal: number; percent?: undefined }

/** A line of the receipt. The amounts are signed minor units, as they are stored. */
interface Line {
  id: string
  amount: number
  priceBeforeDiscount: number | null
  /** 1 for money back in an expense category. */
  refund: number
  currency: string
  /** The currency of the header's wallet. */
  headerCurrency: string
}

type Spread =
  | { ok: true; lines: { id: string; amount: number; priceBeforeDiscount: number }[] }
  | { ok: false; reason: string }

/** Only the lines that get cheaper are in the result. */
export function spreadDiscount(lines: Line[], discount: Discount): Spread {
  const own = lines.filter(({ currency, headerCurrency }) => currency === headerCurrency)
  const covered = own.filter(({ amount }) => amount < 0)
  if (covered.length === 0) {
    return { ok: false, reason: 'There is no line to discount.' }
  }

  // A percent is not taken from money back, but a paid total is what the paper says after it.
  const counted = discount.percent === undefined ? own : own.filter(({ refund }) => !refund)
  const paid = -counted.reduce((sum, { amount }) => sum + amount, 0)
  const total = paidTotalOf(paid, discount)
  if (!total.ok) {
    return total
  }

  const off = paid - total.minor
  const price = -covered.reduce((sum, { amount }) => sum + amount, 0)
  // A share times the discount can be more than a number holds exactly.
  const cuts = covered.map(({ amount }) => Number((BigInt(-amount) * BigInt(off)) / BigInt(price)))
  const amounts = covered.map(({ amount }) => amount)
  const largest = amounts.indexOf(Math.min(...amounts))
  cuts[largest]! += off - cuts.reduce((sum, cut) => sum + cut, 0)
  if (cuts[largest]! >= -covered[largest]!.amount) {
    return { ok: false, reason: 'The discount would take a line to zero.' }
  }

  return {
    ok: true,
    lines: covered
      .map(({ id, amount, priceBeforeDiscount }, at) => ({
        id,
        amount: amount + cuts[at]!,
        priceBeforeDiscount: priceBeforeDiscount ?? amount,
      }))
      .filter((_, at) => cuts[at]! > 0),
  }
}

function paidTotalOf(paid: number, { percent, paidTotal }: Discount) {
  if (percent !== undefined) {
    return takePercentOff(paid, percent)
  }
  if (paidTotal <= 0) {
    return { ok: false as const, reason: 'Type an amount above zero.' }
  }
  return paidTotal < paid
    ? { ok: true as const, minor: paidTotal }
    : { ok: false as const, reason: 'The paid total must be less than the sum of the lines.' }
}
