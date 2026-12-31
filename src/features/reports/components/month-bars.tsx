import { useLoaded } from '@/shared/charts/use-loaded'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatWhole } from '@/shared/money/money'
import type { MonthBars as Bars } from '../logic/chosen'

// The chart library is large, and few pages use it.
const loadChart = () => import('./month-bars-chart')

interface MonthBarsProps {
  /** Of the category. */
  name: string
  /** Undefined until their months are read. */
  bars: Bars | undefined
  currency: CurrencyCode
  onChooseMonth: (month: string) => void
}

export function MonthBars({ bars, currency, ...bar }: MonthBarsProps) {
  const chart = useLoaded(loadChart)
  return (
    <section>
      <div className="flex min-h-[1lh] flex-wrap items-center justify-between gap-x-3 text-xs text-muted">
        <h3 className="font-semibold tracking-wide uppercase">12 months</h3>
        {bars?.usual !== undefined && (
          <p className="flex items-center gap-1.5">
            <span aria-hidden className="w-5 border-t-[1.5px] border-dashed border-ink" />
            usual month <b className="text-ink tabular-nums">{formatWhole(bars.usual, currency)}</b>
          </p>
        )}
      </div>
      <div className="mt-1 h-36">
        {bars && chart && <chart.MonthBarsChart bars={bars} currency={currency} {...bar} />}
      </div>
    </section>
  )
}
