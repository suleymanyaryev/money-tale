import type { CurrencyCode } from '@/shared/money/currencies'
import { signedWhole } from '@/shared/money/amount-text'
import { formatWhole } from '@/shared/money/money'
import { comparisonWords } from '../logic/comparison-words'
import type { Report } from '../logic/report'
import { Figure } from './figure'

interface TotalsCardProps {
  /** The month, or the year or all time. */
  title: string
  /** Undefined until the read has answered. */
  report: Report | undefined
  currency: CurrencyCode
}

export function TotalsCard({ title, report, currency }: TotalsCardProps) {
  const words = report?.comparedTo && comparisonWords(report.comparedTo)
  return (
    <section className="min-w-0 rounded-xl border border-edge bg-surface px-4 py-3">
      <div className="flex flex-wrap gap-x-2 text-xs text-muted">
        <h2 className="font-semibold tracking-wide uppercase">{title}</h2>
        {words?.note && <p>{words.note}</p>}
      </div>
      {/* A number too long for a third of a phone takes a row of its own. */}
      <dl className="mt-2.5 flex flex-wrap gap-3 *:grow *:basis-[28%]">
        <Figure
          title="Income"
          compared={report?.income}
          text={(minor) => formatWhole(minor, currency)}
          beside={words?.beside}
          moreIs="good"
          currency={currency}
          className="text-good"
        />
        <Figure
          title="Expense"
          compared={report?.expense}
          text={(minor) => formatWhole(minor, currency)}
          beside={words?.beside}
          moreIs="bad"
          currency={currency}
          className="text-danger"
        />
        <Figure
          title="Difference"
          compared={report?.difference}
          text={(minor) => signedWhole(minor, currency)}
          beside={words?.beside}
          moreIs="good"
          currency={currency}
        />
      </dl>
      {report?.corrections !== undefined && (
        <p className="mt-3 border-t border-edge pt-2 text-xs text-muted">
          Corrections <b className="tabular-nums">{signedWhole(report.corrections, currency)}</b>,
          not in the numbers above.
        </p>
      )}
    </section>
  )
}
