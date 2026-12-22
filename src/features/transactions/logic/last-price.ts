import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { amountOfPrice, isMeasure, measures } from '@/shared/quantity/quantity'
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
  /** Missing until one is typed. */
  amount?: number | null
}

interface LastPrice {
  /** Unsigned minor units, for one `unitId`. */
  price: number
  /** A measure is always the base of its kind, such as kg. Null when the purchase had no unit. */
  unitId: string | null
  shopId: string | null
  date: string
  isShopOfLine: boolean
  /** Unsigned minor units, for the quantity of the line. */
  proposal?: number
}

const baseUnits = { mass: 'kg', volume: 'l', length: 'm', area: 'm2' }

/** What one unit holds, in the base of a measure or in a counted unit. Only the same `of` compares. */
function contentOf({ unitId, sizeQuantity, sizeUnitId }: Unit) {
  const inner = sizeUnitId ?? unitId
  const measure = inner && isMeasure(inner) ? measures[inner as keyof typeof measures] : undefined
  return {
    of: measure ? baseUnits[measure.kind] : inner,
    each: ((sizeQuantity ?? 1000) / 1000) * (measure?.factor ?? 1),
  }
}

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
  const paid = Math.abs(last.amount) * 1000 * contentOf(per).each
  const price = Math.round(paid / (last.quantity * contentOf(last).each))
  const isCounted = line.unitId !== null && !isMeasure(line.unitId)
  const proposal =
    isCounted && line.quantity !== null && !line.amount ? amountOfPrice(price, line.quantity) : 0
  return {
    price,
    unitId: per.unitId,
    shopId: last.shopId,
    date: last.date,
    isShopOfLine: here !== undefined,
    ...(proposal > 0 && { proposal }),
  }
}

export function lastPriceText(
  { price, unitId, shopId, date, isShopOfLine }: LastPrice,
  { units, shops }: Record<'units' | 'shops', { id: string; name: string }[]>,
  line: { currency: CurrencyCode; date: string },
) {
  const unit = units.find(({ id }) => id === unitId)
  const shop = shops.find(({ id }) => id === shopId)
  const amount = formatAmount(price, line.currency)
  const elsewhere = shop && `at ${shop.name}`
  const day = dateOf(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: date.slice(0, 4) === line.date.slice(0, 4) ? undefined : 'numeric',
  })
  const words = [
    'last',
    unit ? `${amount}/${unit.name}` : amount,
    isShopOfLine ? 'here' : elsewhere,
  ]
  return `${words.filter(Boolean).join(' ')}, ${day}`
}
