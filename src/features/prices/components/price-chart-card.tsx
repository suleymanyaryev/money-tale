import { useLoaded } from '@/shared/charts/use-loaded'
import type { PriceChartProps } from './price-chart'
import { ThreePricesCaption } from './three-prices-caption'

// The chart library is large, and few pages use it.
const loadChart = () => import('./price-chart')

/** The chart with the three prices as its foot. As tall before the chart is loaded. */
export function PriceChartCard({ points, ...props }: PriceChartProps) {
  const chart = useLoaded(loadChart)
  return (
    <div className="min-w-0 rounded-xl border border-edge bg-surface">
      <div className="h-60 px-3 pt-3 pb-1 sm:h-80 sm:px-4">
        {chart && <chart.PriceChart points={points} {...props} />}
      </div>
      <ThreePricesCaption {...props} />
    </div>
  )
}
