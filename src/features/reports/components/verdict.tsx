import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { VerdictSentence } from '../logic/verdict'
import { VerdictSentenceText } from './verdict-sentence-text'

interface VerdictProps {
  /** Undefined until the read has answered. */
  sentences: VerdictSentence[] | undefined
  currency: CurrencyCode
}

/**
 * The first sentence is the headline. The least height is that of the usual three, so the card stays
 * in place while others are read. Where the headline was alone, it is that of the headline.
 */
export function Verdict({ sentences, currency }: VerdictProps) {
  const [wasAlone, setWasAlone] = useState(false)
  if (sentences && (sentences.length === 1) !== wasAlone) {
    setWasAlone(sentences.length === 1)
  }
  return (
    <section
      aria-label="Verdict"
      className={cn('min-h-14 text-muted', wasAlone ? 'max-sm:min-h-19' : 'max-sm:min-h-40')}
    >
      {sentences?.map((sentence, index) => (
        <span
          key={sentence.pattern}
          className={
            index === 0 ? 'mb-1 block text-xl leading-tight font-bold text-ink' : undefined
          }
        >
          <VerdictSentenceText sentence={sentence} currency={currency} />
          {index < sentences.length - 1 && ' '}
        </span>
      ))}
    </section>
  )
}
