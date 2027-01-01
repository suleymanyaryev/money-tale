import {
  shiftMonth,
  shortDayText,
  shortMonthName,
  shortMonthYearText,
} from '@/shared/date/calendar-date'
import type { PricedPurchase } from './priced-purchase'

/** A purchase on the chart. */
export interface PricePoint extends Pick<
  PricedPurchase,
  'id' | 'date' | 'price' | 'itemName' | 'shopName' | 'productName'
> {
  /** Its place on the time axis: its day, and within it the order of entry. */
  time: number
}

const dayLength = 24 * 60 * 60 * 1000

/** In UTC, where every day is equally long. */
const startOf = (date: string) => Date.parse(date)

/** `rows` come newest first, the points oldest first. */
export function pricePointsOf(rows: PricedPurchase[]): PricePoint[] {
  const sameDay = Map.groupBy(rows.toReversed(), ({ date }) => date)
  return [...sameDay.values()].flatMap((ofDay) =>
    ofDay.map(({ id, date, price, itemName, shopName, productName }, index) => ({
      id,
      date,
      // Each has a place of its own, as the chart finds a point by it.
      time: startOf(date) + (index / ofDay.length) * dayLength,
      price,
      itemName,
      shopName,
      productName,
    })),
  )
}

/** The months that start from one day to another, as `2026-12-01`. */
function monthStarts(from: string, to: string) {
  const starts: string[] = []
  for (let month = from.slice(0, 7); `${month}-01` <= to; month = shiftMonth(month, 1)) {
    if (`${month}-01` >= from) {
      starts.push(`${month}-01`)
    }
  }
  return starts
}

/** What the time axis of the points covers and names. There is at least one point. */
export function timeAxisOf(points: PricePoint[], today: string) {
  const [first, last] = [points[0]!, points.at(-1)!]
  // Two purchases of one day would else stand as far apart as those of two years.
  const spare = Math.max(0, 7 * dayLength - (last.time - first.time)) / 2
  const months = monthStarts(first.date, last.date)
  const isThisYear = months.every((month) => month.slice(0, 4) === today.slice(0, 4))
  const monthText = isThisYear ? shortMonthName : shortMonthYearText
  const ticks =
    months.length > 1
      ? months.map((date) => ({ time: startOf(date), text: monthText(date) }))
      : [...new Set([first.date, last.date])].map((date) => ({
          time: startOf(date),
          text: shortDayText(date, today),
        }))
  return { domain: [first.time - spare, last.time + spare] as [number, number], ticks }
}
