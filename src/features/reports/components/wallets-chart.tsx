import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  activeDotLook,
  chartColors,
  gridLook,
  xAxisLook,
  yAxisLook,
} from '@/shared/charts/chart-look'
import { ChartTip } from '@/shared/charts/chart-tip'
import type { CurrencyCode } from '@/shared/money/currencies'
import { shortMonthName, shortMonthYearText } from '@/shared/date/calendar-date'
import { formatShort } from '@/shared/money/money'
import { useMonthChoice } from '../hooks/use-month-choice'
import type { WalletTotals } from '../logic/wallet-totals'
import { TipMonth } from './tip-month'

interface WalletsChartProps {
  points: WalletTotals['points']
  /** The month of the report. A year and all time have none. */
  shown: string | undefined
  currency: CurrencyCode
  /** Of a month that is not the shown one. */
  onChooseMonth: (month: string) => void
}

/** Loaded with `useLoaded`, since it brings the chart library. It fills its parent. */
export function WalletsChart({ points, shown, currency, onChooseMonth }: WalletsChartProps) {
  const { tipMonthRef, choose, onKeyDownCapture } = useMonthChoice(shown, onChooseMonth)
  return (
    <div className="h-full" onKeyDownCapture={onKeyDownCapture}>
      <ResponsiveContainer>
        <AreaChart
          data={points}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          aria-label="What all wallets held at the end of each month. Enter shows the report of a month."
          style={{ cursor: 'pointer' }}
          onClick={({ activeLabel }) => choose(activeLabel)}
        >
          <CartesianGrid {...gridLook} />
          <XAxis
            {...xAxisLook}
            dataKey="month"
            interval="equidistantPreserveStart"
            tickFormatter={(month: string) =>
              // Beyond a year the names repeat.
              points.length > 12 ? shortMonthYearText(`${month}-01`) : shortMonthName(`${month}-01`)
            }
          />
          <YAxis
            {...yAxisLook}
            width="auto"
            tickFormatter={(minor: number) => formatShort(minor, currency)}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: chartColors.muted }}
            content={({ active, label }) => {
              const point = active && points.find(({ month }) => month === label)
              const monthText = point && shortMonthYearText(`${point.month}-01`)
              return point ? (
                <ChartTip
                  title={point.isToday ? 'Today' : `End of ${monthText}`}
                  currency={currency}
                  amounts={[{ name: 'All wallets', amount: point.amount }]}
                />
              ) : null
            }}
          />
          <Area
            dataKey="amount"
            stroke={chartColors.success}
            strokeWidth={2}
            fill={chartColors.success}
            fillOpacity={0.15}
            activeDot={activeDotLook}
            isAnimationActive={false}
          />
          <TipMonth monthRef={tipMonthRef} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
