import { shortDayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import {
  contentOf,
  exactPrice,
  isMeasure,
  roundedPrice,
  roundedQuotient,
  shownPer,
  type Quantity,
  type QuantityOrNone,
} from '@/shared/quantity/quantity'
import type { Named } from '@/shared/names/named'

export interface Purchase extends Quantity {
  /** Minor units as paid, below zero. */
  amount: number
  currency: CurrencyCode
  shopId: string | null
  date: string
  createdAt: string
}

interface PricedLine extends QuantityOrNone {
  currency: CurrencyCode
  shopId: string | null
  date: string
  /** Missing until the line is saved, which puts it after all of its day. */
  createdAt?: string
  /** Below zero for money out. Missing until one is typed. */
  amount?: number | null
}

export interface LastPrice {
  /** Unsigned minor units, for one `unitId`. */
  price: number
  /** A measure is always the base of its kind, such as kg. Null when the purchase had no unit. */
  unitId: string | null
  shopId: string | null
  date: string
  isShopOfLine: boolean
  /** Unsigned minor units, for the quantity of the line. */
  proposal?: number
  /** How the price of the line compares, once it has a quantity and an amount paid. */
  change?: { than: 'dearer' | 'cheaper' | 'equal'; percent: number }
}

/** `purchases` are of the item or product of the line, newest first. */
export function lastPrice(purchases: Purchase[], line: PricedLine): LastPrice | undefined {
  const earlier = purchases.filter(
    ({ currency, date, createdAt }) =>
      currency === line.currency &&
      (date < line.date || (date === line.date && (!line.createdAt || createdAt < line.createdAt))),
  )
  // A quantity with no unit is itself what compares. With neither, the newest purchase decides.
  const own = line.unitId || line.quantity !== null ? line : undefined
  const wanted = own ?? earlier[0]
  if (!wanted) {
    return undefined
  }
  const comparable = earlier.filter((purchase) => contentOf(purchase).of === contentOf(wanted).of)
  const here = comparable.find(({ shopId }) => shopId && shopId === line.shopId)
  const last = here ?? comparable[0]
  if (!last) {
    return undefined
  }

  const per = shownPer(own ?? last)
  const before = exactPrice(Math.abs(last.amount), last)
  const price = roundedPrice(before, per)
  const isCounted = line.unitId !== null && !isMeasure(line.unitId)
  const proposal =
    isCounted && line.quantity !== null && !line.amount
      ? roundedQuotient(before.paid * BigInt(line.quantity) * contentOf(line).each, before.bought)
      : 0

  function changeOf(amount: number, quantity: number) {
    const now = exactPrice(-amount, { ...line, quantity })
    if (roundedPrice(now, per) === price) {
      return { than: 'equal' as const, percent: 0 }
    }
    const paidNow = now.paid * before.bought
    const paidBefore = before.paid * now.bought
    return paidNow > paidBefore
      ? {
          than: 'dearer' as const,
          percent: roundedQuotient((paidNow - paidBefore) * 100n, paidBefore),
        }
      : {
          than: 'cheaper' as const,
          percent: roundedQuotient((paidBefore - paidNow) * 100n, paidBefore),
        }
  }

  return {
    price,
    unitId: per.unitId,
    shopId: last.shopId,
    date: last.date,
    isShopOfLine: here !== undefined,
    ...(proposal > 0 && { proposal }),
    ...(line.amount &&
      line.amount < 0 &&
      line.quantity !== null && { change: changeOf(line.amount, line.quantity) }),
  }
}

/** A change below half a percent is still not equal. */
function changeText({ than, percent }: NonNullable<LastPrice['change']>) {
  if (than === 'equal') {
    return '='
  }
  return `${than === 'dearer' ? '▲' : '▼'} ${percent === 0 ? '<1' : percent} %`
}

type Names = Record<'units' | 'shops', Named[]>

function priceText({ price, unitId }: LastPrice, units: Names['units'], currency: CurrencyCode) {
  const unit = units.find(({ id }) => id === unitId)
  const amount = formatAmount(price, currency)
  return unit ? `${amount}/${unit.name}` : amount
}

export function lastBoughtText(
  last: LastPrice,
  { units, shops }: Names,
  line: { currency: CurrencyCode; date: string },
) {
  const price = priceText(last, units, line.currency)
  return [
    last.change ? `${price} ${changeText(last.change)}` : price,
    shops.find(({ id }) => id === last.shopId)?.name,
    shortDayText(last.date, line.date),
  ]
    .filter(Boolean)
    .join(', ')
}

export function lastPriceText(
  last: LastPrice,
  { units, shops }: Names,
  line: { currency: CurrencyCode; date: string },
) {
  const shop = shops.find(({ id }) => id === last.shopId)
  const elsewhere = shop && `at ${shop.name}`
  const words = [
    'last',
    priceText(last, units, line.currency),
    last.isShopOfLine ? 'here' : elsewhere,
  ]
  return `${words.filter(Boolean).join(' ')}, ${shortDayText(last.date, line.date)}`
}
