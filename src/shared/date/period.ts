/** The first and the last month, as `2026-10`. Both or neither, and equal for one month. */
export interface PeriodOrNone {
  periodStart: string | null
  periodEnd: string | null
}

const notAMonth = 'not a month, such as 2026-10 or 2026-06..2026-11'

/** Undefined when the two months are a period. */
export function periodProblem(first: string | null, last: string | null) {
  if (Boolean(first) !== Boolean(last)) {
    return 'needs both months, such as 2026-06..2026-11'
  }
  for (const month of [first, last]) {
    if (!month || !/^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/.test(month)) {
      return notAMonth
    }
  }
  return last! < first! ? 'the first month goes first, such as 2026-06..2026-11' : undefined
}
