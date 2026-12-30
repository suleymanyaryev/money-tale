import type { Compared } from './compared'
import type { ReportRow } from './report'
import { monthAverage, sumsOf } from './sums'

/** Each amount is the sum of the expense from the first day of the month up to this day. */
interface ForecastDay {
  date: string
  /** Undefined after today. */
  spent: number | undefined
  /** Undefined before today, where it starts from what is spent. */
  forecast: number | undefined
  /** Of the average month of the usual. */
  usual: number
}

export interface Forecast {
  /** The expense at the end of the month, beside that of a usual month. */
  end: Compared
  days: ForecastDay[]
}

/** The expense from the first up to each day of the month, at the index of that day. */
function expenseByDay(rows: ReportRow[]) {
  const days = Array.from({ length: 32 }, (): ReportRow[] => [])
  for (const row of rows) {
    days[Number(row.date.slice(8))]!.push(row)
  }
  const sums: number[] = []
  let sum = 0
  for (const day of days) {
    sum += sumsOf(day).expense
    sums.push(sum)
  }
  return sums
}

/** What is spent up to today, and then what the rest of the month costs on average in `usualMonths`. */
export function forecastOf(rows: ReportRow[], today: string, usualMonths: string[]): Forecast {
  const month = today.slice(0, 7)
  const todayDay = Number(today.slice(8))
  // A row dated after today is left out: the usual rest of the month stands for what comes.
  const spent = expenseByDay(rows.filter(({ date }) => date.startsWith(month) && date <= today))
  const usual = expenseByDay(rows.filter(({ date }) => usualMonths.includes(date.slice(0, 7))))
  const average = (sum: number) => monthAverage(sum, usualMonths)
  const [year, number] = month.split('-').map(Number) as [number, number]
  const lastDay = new Date(year, number, 0).getDate()

  const days = Array.from({ length: lastDay }, (_, index): ForecastDay => {
    const day = index + 1
    // The last day also stands for the days that only a longer month has.
    const usualDay = day === lastDay ? 31 : day
    return {
      date: `${month}-${String(day).padStart(2, '0')}`,
      spent: day <= todayDay ? spent[day] : undefined,
      forecast:
        day >= todayDay
          ? spent[todayDay]! + average(usual[usualDay]! - usual[todayDay]!)
          : undefined,
      usual: average(usual[usualDay]!),
    }
  })
  const last = days.at(-1)!
  return { end: { amount: last.forecast!, before: last.usual }, days }
}
