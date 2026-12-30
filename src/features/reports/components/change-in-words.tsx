import type { CurrencyCode } from '@/shared/money/currencies'
import { cn } from '@/shared/lib/cn'
import { formatWhole } from '@/shared/money/money'
import { changeColor } from '../logic/change-color'
import type { Change, ComparedTo } from '../logic/compared'
import { comparisonWords } from '../logic/comparison-words'

interface ChangeInWordsProps {
  change: Change
  comparedTo: ComparedTo
  currency: CurrencyCode
}

/** "300 more than usual" or "about as usual", for the expense in a sentence. */
export function ChangeInWords({ change, comparedTo, currency }: ChangeInWordsProps) {
  const { than, same } = comparisonWords(comparedTo)
  if (change.isAboutSame) {
    return same
  }
  return (
    <>
      <b className={cn('tabular-nums', changeColor(change, 'bad'))}>
        {formatWhole(Math.abs(change.by), currency)} {change.by > 0 ? 'more' : 'less'}
      </b>{' '}
      {than}
    </>
  )
}
