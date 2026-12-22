import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { isMeasure, measures } from '@/shared/quantity/quantity'
import { dateOf } from './days'
import type { Quantity } from './read-quantity'

type Unit = Omit<Quantity, 'quantity'>

export interface Purchase extends Quantity {
  /** Minor units as paid, below zero. */
  amount: number
  currency: CurrencyCode
  shopId: string | null
  date: string
  createdAt: string
}

interface PricedLine extends Unit {
  currency: CurrencyCode
  shopId: string | null
  date: string
  /** Missing until the line is saved, which puts it after all of its day. */
  createdAt?: string
  quantity: number | null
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

const baseUnits = { mass: 'kg', volume: 'l', length: 'm', area: 'm2' }

/**
 * What one unit holds, in millionths of the base of a measure or of a counted unit. Only the same
 * `of` compares.
 */
function contentOf({ unitId, sizeQuantity, sizeUnitId }: Unit) {
  const inner = sizeUnitId ?? unitId
  const measure = inner && isMeasure(inner) ? measures[inner as keyof typeof measures] : undefined
  return {
    of: measure ? baseUnits[measure.kind] : inner,
    each: BigInt(sizeQuantity ?? 1000) * BigInt((measure?.factor ?? 1) * 1000),
  }
}

/** Both are unsigned. A half goes up. */
const rounded = (amount: bigint, by: bigint) => Number((amount * 2n + by) / (by * 2n))

/** The unit a price is shown per. */
const shownPer = (unit: Unit): Unit =>
  unit.unitId && isMeasure(unit.unitId) ? { ...unit, unitId: contentOf(unit).of } : unit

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
  const paid = BigInt(Math.abs(last.amount))
  const bought = BigInt(last.quantity) * contentOf(last).each
  const price = rounded(paid * 1000n * contentOf(per).each, bought)
  const isCounted = line.unitId !== null && !isMeasure(line.unitId)
  const proposal =
    isCounted && line.quantity !== null && !line.amount
      ? rounded(paid * BigInt(line.quantity) * contentOf(line).each, bought)
      : 0

  function changeOf(amount: number, quantity: number) {
    const paidNow = BigInt(-amount)
    const boughtNow = BigInt(quantity) * contentOf(line).each
    if (rounded(paidNow * 1000n * contentOf(per).each, boughtNow) === price) {
      return { than: 'equal' as const, percent: 0 }
    }
    const now = paidNow * bought
    const before = paid * boughtNow
    return now > before
      ? { than: 'dearer' as const, percent: rounded((now - before) * 100n, before) }
      : { than: 'cheaper' as const, percent: rounded((before - now) * 100n, before) }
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
export function changeText({ than, percent }: NonNullable<LastPrice['change']>) {
  if (than === 'equal') {
    return '='
  }
  return `${than === 'dearer' ? '▲' : '▼'} ${percent === 0 ? '<1' : percent} %`
}

/** The day has its year when that is not the year of the line. */
const dayText = (date: string, lineDate: string) =>
  dateOf(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: date.slice(0, 4) === lineDate.slice(0, 4) ? undefined : 'numeric',
  })

type Names = Record<'units' | 'shops', { id: string; name: string }[]>

function priceText({ price, unitId }: LastPrice, units: Names['units'], currency: CurrencyCode) {
  const unit = units.find(({ id }) => id === unitId)
  const amount = formatAmount(price, currency)
  return unit ? `${amount}/${unit.name}` : amount
}

/** All of what the Last cell shows, which a narrow grid cuts, and where and when it was. */
export function lastBoughtText(
  last: LastPrice,
  { units, shops }: Names,
  line: { currency: CurrencyCode; date: string },
) {
  const price = priceText(last, units, line.currency)
  return [
    last.change ? `${price} ${changeText(last.change)}` : price,
    shops.find(({ id }) => id === last.shopId)?.name,
    dayText(last.date, line.date),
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
  return `${words.filter(Boolean).join(' ')}, ${dayText(last.date, line.date)}`
}
