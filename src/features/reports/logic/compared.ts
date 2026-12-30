export interface Compared {
  amount: number
  /**
   * What the amount is set beside: the usual of a month, or the year before of a year. Undefined
   * where there is nothing to compare with.
   */
  before: number | undefined
}

/** What the numbers of a report are set beside. */
export type ComparedTo =
  /** Up to `day` of each month, where the shown month is not over. */
  | { to: 'usual'; day: number | undefined }
  /** The year before, up to `lastDate`, where the shown year is not over. */
  | { to: 'year'; year: number; lastDate: string | undefined }

export interface Change {
  /** Above zero for more than before. */
  by: number
  /** Within 5% of the amount before. */
  isAboutSame: boolean
}

export function changeOf({ amount, before }: Compared): Change | undefined {
  if (before === undefined) {
    return undefined
  }
  const by = amount - before
  return { by, isAboutSame: Math.abs(by) * 20 <= Math.abs(before) }
}
