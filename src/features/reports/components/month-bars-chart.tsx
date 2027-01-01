import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import { chartColors, gridLook, xAxisLook, yAxisLook } from '@/shared/charts/chart-look'
import { ChartTip } from '@/shared/charts/chart-tip'
import { monthYearText, shortMonthName } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatShort } from '@/shared/money/money'
import { useMonthChoice } from '../hooks/use-month-choice'
import type { MonthBars } from '../logic/chosen'
import { TipMonth } from './tip-month'

type Month = MonthBars['months'][number]

interface MonthBarsChartProps {
  name: string
  bars: MonthBars
  currency: CurrencyCode
  /** Of a month that is not the shown one. */
  onChooseMonth: (month: string) => void
}

/** Loaded with `useLoaded`, since it brings the chart library. It fills its parent. */
export function MonthBarsChart({
  name,
  bars: { months, shown, usual },
  currency,
  onChooseMonth,
}: MonthBarsChartProps) {
  const { tipMonthRef, choose, onKeyDownCapture } = useMonthChoice(shown, onChooseMonth)
  const lastText = monthYearText(`${months.at(-1)!.month}-01`)
  return (
    <div className="h-full" onKeyDownCapture={onKeyDownCapture}>
      <ResponsiveContainer>
        <BarChart
          data={months}
          margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
          aria-label={`${name} in the 12 months up to ${lastText}. Enter shows the report of a month.`}
          style={{ cursor: 'pointer' }}
          onClick={({ activeLabel }) => choose(activeLabel)}
        >
          <CartesianGrid {...gridLook} />
          <XAxis
            {...xAxisLook}
            dataKey="month"
            // On a narrow phone every second month, so that the names do not run together.
            interval="equidistantPreserveEnd"
            minTickGap={2}
            tickFormatter={(month: string) => shortMonthName(`${month}-01`)}
          />
          <YAxis
            {...yAxisLook}
            width="auto"
            tickFormatter={(minor: number) => formatShort(minor, currency)}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: chartColors.line, fillOpacity: 0.5 }}
            content={({ active, label }) => {
              const bar = active && months.find(({ month }) => month === label)
              return bar ? (
                <ChartTip
                  title={monthYearText(`${bar.month}-01`)}
                  currency={currency}
                  amounts={[
                    { name, amount: bar.amount },
                    { name: 'Usual month', amount: usual },
                  ]}
                />
              ) : null
            }}
          />
          <Bar
            dataKey="amount"
            maxBarSize={24}
            isAnimationActive={false}
            shape={({ x, y, width, height, payload }: BarShapeProps) => {
              // Every month of a year is in its report.
              const isShown = shown === undefined || (payload as Month).month === shown
              return (
                <Rectangle
                  {...{ x, y, width, height }}
                  radius={[3, 3, 0, 0]}
                  fill={isShown ? chartColors.accent : chartColors.muted}
                  fillOpacity={isShown ? 1 : 0.45}
                />
              )
            }}
          />
          {usual !== undefined && (
            <ReferenceLine
              y={usual}
              // A usual above every bar has to be seen too.
              ifOverflow="extendDomain"
              stroke={chartColors.ink}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          )}
          <TipMonth monthRef={tipMonthRef} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
