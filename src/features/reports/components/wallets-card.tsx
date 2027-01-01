import { MissingRates } from '@/features/wallets'
import { shortMonthYearText } from '@/shared/date/calendar-date'
import { useLoaded } from '@/shared/charts/use-loaded'
import type { CurrencyCode } from '@/shared/money/currencies'
import { signedWhole } from '@/shared/money/amount-text'
import { formatWhole } from '@/shared/money/money'
import type { WalletTotals } from '../logic/wallet-totals'

// The chart library is large, and few pages use it.
const loadChart = () => import('./wallets-chart')

interface WalletsCardProps {
  /** Undefined until the reads have answered. */
  totals: WalletTotals | undefined
  /** The month of the report. A year and all time have none. */
  shown: string | undefined
  currency: CurrencyCode
  onChooseMonth: (month: string) => void
}

const monthText = (month: string) => shortMonthYearText(`${month}-01`)

export function WalletsCard({ totals, currency, ...chosen }: WalletsCardProps) {
  const chart = useLoaded(loadChart)
  const first = totals?.points[0]
  const last = totals?.points.at(-1)
  return (
    <section
      aria-label="What I have"
      className="min-w-0 rounded-xl border border-edge bg-surface px-4 py-3"
    >
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">What I have</h2>
      <div className="mt-1 min-h-7 text-sm">
        {first && last && (
          <p>
            <b className="text-lg">{formatWhole(last.amount, currency)}</b> in all wallets
            {!last.isToday && ` at the end of ${monthText(last.month)}`}
            {first !== last && (
              <>
                ,{' '}
                <span className="whitespace-nowrap text-muted">
                  {signedWhole(last.amount - first.amount, currency)} since the end of{' '}
                  {monthText(first.month)}
                </span>
              </>
            )}
          </p>
        )}
        {totals && totals.missing.length > 0 && (
          <MissingRates
            currencies={totals.missing.map((left) =>
              left.month === last?.month
                ? left.currency
                : `${left.currency} up to ${monthText(left.month)}`,
            )}
          />
        )}
      </div>
      <div className="h-28">
        {totals && chart && (
          <chart.WalletsChart points={totals.points} currency={currency} {...chosen} />
        )}
      </div>
    </section>
  )
}
