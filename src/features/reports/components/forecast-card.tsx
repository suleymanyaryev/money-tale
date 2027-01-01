import { useLoaded } from '@/shared/charts/use-loaded'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatWhole } from '@/shared/money/money'
import type { Forecast } from '../logic/forecast'
import { ForecastLegend } from './forecast-legend'

// The chart library is large, and few pages use it.
const loadChart = () => import('./forecast-chart')

interface ForecastCardProps {
  /** Undefined until the read has answered. */
  forecast: Forecast | undefined
  currency: CurrencyCode
}

export function ForecastCard({ forecast, currency }: ForecastCardProps) {
  const chart = useLoaded(loadChart)
  return (
    <section className="min-w-0 rounded-xl border border-edge bg-surface px-4 py-3">
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Where it ends</h2>
      <div className="mt-1 min-h-7 text-sm">
        {forecast && (
          <p>
            About <b className="text-lg">{formatWhole(forecast.end.amount, currency)}</b> by the end
            of the month,{' '}
            <span className="whitespace-nowrap text-muted">
              usual {formatWhole(forecast.end.before!, currency)}
            </span>
          </p>
        )}
      </div>
      <div className="h-28">
        {forecast && chart && <chart.ForecastChart forecast={forecast} currency={currency} />}
      </div>
      <ForecastLegend />
    </section>
  )
}
