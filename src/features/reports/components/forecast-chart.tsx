import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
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
import { dayMonthText, monthYearText } from '@/shared/date/calendar-date'
import { formatShort } from '@/shared/money/money'
import type { Forecast } from '../logic/forecast'

interface ForecastChartProps {
  forecast: Forecast
  currency: CurrencyCode
}

/** Loaded with `useLoaded`, since it brings the chart library. It fills its parent. */
export function ForecastChart({ forecast: { days, end }, currency }: ForecastChartProps) {
  const [first, last] = [days[0]!.date, days.at(-1)!.date]
  return (
    <ResponsiveContainer>
      <LineChart
        data={days}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        aria-label={`The expense of ${monthYearText(first)} day by day, with the forecast and the usual month`}
      >
        <CartesianGrid {...gridLook} />
        <XAxis
          {...xAxisLook}
          dataKey="date"
          ticks={[first, days[7]!.date, days[14]!.date, days[21]!.date, last]}
          tickFormatter={(date: string) => String(Number(date.slice(8)))}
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
            const day = active && days.find(({ date }) => date === label)
            return day ? (
              <ChartTip
                title={dayMonthText(day.date)}
                currency={currency}
                amounts={[
                  { name: 'This month', amount: day.spent },
                  // Today has both, and the forecast only starts there.
                  { name: 'Forecast', amount: day.spent === undefined ? day.forecast : undefined },
                  { name: 'Usual month', amount: day.usual },
                ]}
              />
            ) : null
          }}
        />
        <Line
          dataKey="usual"
          stroke={chartColors.muted}
          strokeOpacity={0.6}
          strokeWidth={1.5}
          dot={false}
          activeDot={activeDotLook}
          isAnimationActive={false}
        />
        <Line
          dataKey="forecast"
          stroke={chartColors.accent}
          strokeWidth={2}
          strokeDasharray="5 4"
          dot={false}
          activeDot={activeDotLook}
          isAnimationActive={false}
        />
        <Line
          dataKey="spent"
          stroke={chartColors.accent}
          strokeWidth={2.5}
          dot={false}
          activeDot={activeDotLook}
          isAnimationActive={false}
        />
        <ReferenceDot
          x={last}
          y={end.amount}
          r={4}
          fill={chartColors.card}
          stroke={chartColors.accent}
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
