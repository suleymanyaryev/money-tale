import type { CurrencyCode } from '@/shared/money/currencies'
import { signedWhole } from '@/shared/money/amount-text'
import { formatWhole } from '@/shared/money/money'
import type { VerdictSentence } from '../logic/verdict'
import { comparisonWords } from '../logic/comparison-words'
import { ChangeInWords } from './change-in-words'
import { NameList } from './name-list'

interface VerdictSentenceTextProps {
  sentence: VerdictSentence
  currency: CurrencyCode
}

export function VerdictSentenceText({ sentence, currency }: VerdictSentenceTextProps) {
  switch (sentence.pattern) {
    case 'forecast': {
      return (
        <>
          On the way to about {formatWhole(sentence.end, currency)} this month,{' '}
          <ChangeInWords {...sentence} currency={currency} />.
        </>
      )
    }
    case 'totals': {
      const { soFar, year } = sentence
      const inYear = year === undefined ? '' : ` in ${year}`
      const when = soFar ? `So far${inYear}` : inYear && `In ${year}`
      return (
        <>
          {when ? `${when} you` : 'You'} spent{' '}
          <span className="text-danger">{formatWhole(sentence.expense, currency)}</span> and earned{' '}
          <span className="text-good">{formatWhole(sentence.income, currency)}</span>, which leaves{' '}
          <span className="whitespace-nowrap">{signedWhole(sentence.difference, currency)}</span>.
        </>
      )
    }
    case 'comparison': {
      return (
        <>
          Spending was <ChangeInWords {...sentence} currency={currency} />.
        </>
      )
    }
    case 'categories': {
      const { more, less, comparedTo } = sentence
      const { than } = comparisonWords(comparedTo)
      return (
        <>
          {more.length > 0 && (
            <>
              <NameList names={more} /> took <b className="text-danger">more</b> {than}
            </>
          )}
          {more.length > 0 && less.length > 0 && '; '}
          {less.length > 0 && (
            <>
              <NameList names={less} /> took <b className="text-good">less</b>
              {more.length === 0 && ` ${than}`}
            </>
          )}
          .
        </>
      )
    }
  }
}
