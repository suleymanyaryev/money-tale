import { categoriesSentenceOf } from './categories-sentence'
import type { CategoryLine } from './category-lines'
import { changeOf, type Change, type Compared, type ComparedTo } from './compared'

/** What a sentence of the verdict says. The page words it. */
export type VerdictSentence =
  /** What the expense comes to at the end of the month. */
  | { pattern: 'forecast'; end: number; change: Change; comparedTo: ComparedTo }
  | {
      pattern: 'totals'
      /** Named only for a report of a year. */
      year?: number
      soFar: boolean
      expense: number
      income: number
      difference: number
    }
  /** How the expense compares, where there is no forecast to say it. */
  | { pattern: 'comparison'; change: Change; comparedTo: ComparedTo }
  /** The names of the categories that took more and less, the largest change first. */
  | { pattern: 'categories'; more: string[]; less: string[]; comparedTo: ComparedTo }

interface VerdictNumbers {
  income: Compared
  expense: Compared
  difference: Compared
  year: number | undefined
  /** Whether today is in the month or the year. */
  isCurrent: boolean
  /** The expense at the end of the current month. */
  end: Compared | undefined
  /** Of the expense, the largest change first. */
  lines: CategoryLine[]
  /** Undefined where the numbers have nothing beside them. */
  comparedTo: ComparedTo | undefined
}

export function verdictOf(numbers: VerdictNumbers) {
  const { income, expense, difference, year, isCurrent, end, lines, comparedTo } = numbers
  const sentences: VerdictSentence[] = [
    {
      pattern: 'totals',
      year,
      soFar: isCurrent,
      expense: expense.amount,
      income: income.amount,
      difference: difference.amount,
    },
  ]
  if (!comparedTo) {
    return sentences
  }
  const endChange = end && changeOf(end)
  const change = changeOf(expense)
  if (endChange) {
    sentences.unshift({ pattern: 'forecast', end: end.amount, change: endChange, comparedTo })
  } else if (change) {
    sentences.push({ pattern: 'comparison', change, comparedTo })
  }
  // By an early day a usual month has next to nothing, of which every change is more than 1%.
  const categories = categoriesSentenceOf(lines, (end ?? expense).before)
  if (categories) {
    sentences.push({ ...categories, comparedTo })
  }
  return sentences
}
