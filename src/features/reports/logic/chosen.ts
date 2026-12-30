import { compareNames } from '@/shared/names/compare-names'
import { keysOf } from './category-lines'
import type { Compared } from './compared'
import type { ReportRow } from './report'
import { sideOf, valueOn, type Side } from './side-of'
import { monthAverage } from './sums'

/** The category to look into. */
export interface Chosen {
  /** Of its line in "What changed". */
  key: string
  side: Side
  /** False while the rows do not yet reach back to the first bar. */
  areBarsRead: boolean
}

export interface Share {
  /** Of the item or the shop, and null for the lines without one. */
  id: string | null
  name: string
  amount: number
}

export interface MonthBars {
  /** The twelve up to the shown one, or those of the shown year. */
  months: { month: string; amount: number }[]
  /** The month of the report. A year has none. */
  shown: string | undefined
  /** Of a whole month, as the bars are. A year has none. */
  usual: number | undefined
}

export interface ChosenReport extends Compared {
  /** Undefined until all their months are read, and for all time. */
  bars: MonthBars | undefined
  /** By their parent item. Empty where no line has one, as the shops. */
  items: Share[]
  shops: Share[]
  /** Those that make up the amount, in the order they were read in. */
  transactions: ReportRow[]
}

/** The largest first, and the lines without one last. */
function sharesOf(
  rows: ReportRow[],
  side: Side,
  groupOf: (row: ReportRow) => { id: string | null; name: string | null },
) {
  const shares = new Map<string | null, Share>()
  for (const row of rows) {
    const { id, name } = groupOf(row)
    const share = shares.get(id) ?? { id, name: name ?? 'None', amount: 0 }
    share.amount += valueOn(side, row)
    shares.set(id, share)
  }
  const none = shares.get(null)
  shares.delete(null)
  const named = [...shares.values()].toSorted(
    (a, b) => b.amount - a.amount || compareNames(a.name, b.name),
  )
  return none && named.length > 0 ? [...named, none] : named
}

interface ChosenRows {
  /** Every row that was read. */
  all: ReportRow[]
  now: ReportRow[]
  before: ReportRow[]
}

interface BarMonths {
  /** Undefined for a report with no bars. */
  months: string[] | undefined
  shown: string | undefined
  usualMonths: string[]
}

export function chosenOf(
  rows: ChosenRows,
  { key, side, areBarsRead }: Chosen,
  { months, shown, usualMonths }: BarMonths,
  toSpan: (sum: number) => number | undefined,
): ChosenReport {
  const chosen = (from: ReportRow[]) =>
    from.filter((row) => {
      const own = sideOf(row)
      return own !== undefined && keysOf(row, own).includes(key)
    })
  const sum = (from: ReportRow[]) => from.reduce((total, row) => total + valueOn(side, row), 0)
  const transactions = chosen(rows.now)

  function barsOf(barMonths: string[]): MonthBars {
    const amounts = new Map<string, number>()
    for (const row of chosen(rows.all)) {
      const rowMonth = row.date.slice(0, 7)
      amounts.set(rowMonth, (amounts.get(rowMonth) ?? 0) + valueOn(side, row))
    }
    const amountOf = (of: string) => amounts.get(of) ?? 0
    return {
      months: barMonths.map((month) => ({ month, amount: amountOf(month) })),
      shown,
      usual:
        usualMonths.length > 0
          ? monthAverage(
              usualMonths.reduce((total, of) => total + amountOf(of), 0),
              usualMonths,
            )
          : undefined,
    }
  }

  return {
    amount: sum(transactions),
    before: toSpan(sum(chosen(rows.before))),
    bars: months && areBarsRead ? barsOf(months) : undefined,
    items: sharesOf(transactions, side, (row) => ({
      id: row.parentItemId ?? row.itemId,
      name: row.parentItemName ?? row.itemName,
    })),
    shops: sharesOf(transactions, side, ({ shopId, shopName }) => ({ id: shopId, name: shopName })),
    transactions,
  }
}
