import { dayMonthText } from '@/shared/date/calendar-date'
import type { ComparedTo } from './compared'

/** How the page names what its numbers are set beside. */
export function comparisonWords(comparedTo: ComparedTo) {
  if (comparedTo.to === 'usual') {
    const { day } = comparedTo
    return {
      title: 'Usual',
      /** Before an amount. */
      beside: 'usual',
      upTo: day === undefined ? undefined : `by day ${day}`,
      note: day === undefined ? undefined : `usual by day ${day}`,
      than: 'than usual',
      same: 'about as usual',
    }
  }
  const { year, lastDate } = comparedTo
  const upTo = lastDate && `up to ${dayMonthText(lastDate)}`
  const inYear = [`in ${year}`, upTo].filter(Boolean).join(' ')
  return {
    title: String(year),
    // The colon keeps the year apart from the amount.
    beside: `${year}:`,
    upTo,
    note: upTo && `${year} ${upTo}`,
    than: `than ${inYear}`,
    same: `about the same as ${inYear}`,
  }
}
