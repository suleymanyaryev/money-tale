/** The first and the last month, as `2026-10`. Both or neither, and equal for one month. */
export interface PeriodOrNone {
  periodStart: string | null
  periodEnd: string | null
}

const example = 'Type months, such as 2026-10 or 2026-06..2026-11.'

/** Undefined when the two months are a period. */
export function periodProblem(first: string | null, last: string | null) {
  if (Boolean(first) !== Boolean(last)) {
    return 'A period needs both its months, such as 2026-06..2026-11.'
  }
  for (const month of [first, last]) {
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return example
    }
    if (!/^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/.test(month)) {
      return `There is no month ${month}. ${example}`
    }
  }
  return last! < first!
    ? 'The last month is before the first. Type the first one first, such as 2026-06..2026-11.'
    : undefined
}
