import { shortMonthName, shortMonthYearText } from '@/shared/date/calendar-date'
import { periodProblem, type PeriodOrNone } from '@/shared/date/period'

type PeriodReading =
  { ok: true; period: { periodStart: string; periodEnd: string } } | { ok: false; reason: string }

/** `2026-10` or `2026-06..2026-11`, as typed after `period:`. */
export function readPeriod(typed: string): PeriodReading {
  const at = typed.indexOf('..')
  const periodStart = at === -1 ? typed : typed.slice(0, at)
  const periodEnd = at === -1 ? typed : typed.slice(at + 2)
  const reason = periodProblem(periodStart, periodEnd)
  return reason ? { ok: false, reason } : { ok: true, period: { periodStart, periodEnd } }
}

/** As it is typed. Empty with no period. */
export function periodText({ periodStart, periodEnd }: PeriodOrNone) {
  return periodStart === periodEnd ? (periodStart ?? '') : `${periodStart}..${periodEnd}`
}

/** `Oct 2026` or `Jun – Nov 2026`. Empty with no period. */
export function periodForReading({ periodStart, periodEnd }: PeriodOrNone) {
  if (!periodStart || !periodEnd) {
    return ''
  }
  const firstDay = `${periodStart}-01`
  const last = shortMonthYearText(`${periodEnd}-01`)
  if (periodStart === periodEnd) {
    return last
  }
  const sameYear = periodStart.slice(0, 4) === periodEnd.slice(0, 4)
  return `${sameYear ? shortMonthName(firstDay) : shortMonthYearText(firstDay)} – ${last}`
}
