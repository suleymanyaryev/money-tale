import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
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
import { shortDayText } from '@/shared/date/calendar-date'
import { formatAmount } from '@/shared/money/money'
import { timeAxisOf, type PricePoint } from '../logic/price-points'
import { itemBoughtText } from '../logic/purchase-texts'
import { markColors } from './mark-colors'
import type { ThreePricesCaptionProps } from './three-prices-caption'

export interface PriceChartProps extends ThreePricesCaptionProps {
  /** One or more, the oldest first. */
  points: PricePoint[]
}

/** The colour of the card around the letters keeps them readable on a line of the grid. */
const labelLook = {
  fontSize: 11,
  halo: { stroke: chartColors.card, strokeWidth: 4 },
}

/** Loaded with `useLoaded`, since it brings the chart library. It fills its parent. */
export function PriceChart({ points, three, currency, priceUnit, today }: PriceChartProps) {
  const { domain, ticks } = timeAxisOf(points, today)
  const { last, lowest, highest } = three
  // A longer price leaves a phone no room for the line. It stands in the caption too.
  const isShort = formatAmount(highest.price, currency).length <= '1,234.50'.length
  const labelText = (name: string, price: number) =>
    isShort ? `${name} ${formatAmount(price, currency)}` : name
  const lastText = labelText('Last', last.price)
  const isOne = points.length === 1
  return (
    <ResponsiveContainer>
      <LineChart
        data={points}
        // The last price stands to the right of its point.
        margin={{ top: 18, right: 8 + lastText.length * 6, bottom: 0, left: 0 }}
        aria-label={`The paid price in ${priceUnit} over time, one point per purchase`}
      >
        <CartesianGrid {...gridLook} />
        <XAxis
          {...xAxisLook}
          dataKey="time"
          type="number"
          domain={domain}
          padding={{ left: 12, right: 8 }}
          ticks={ticks.map(({ time }) => time)}
          interval="equidistantPreserveStart"
          minTickGap={24}
          tickFormatter={(time: number) => ticks.find((tick) => tick.time === time)?.text ?? ''}
        />
        <YAxis
          {...yAxisLook}
          width="auto"
          // Around one price alone the axis would step by the smallest coin.
          domain={[lowest.price === highest.price ? 0 : 'auto', 'auto']}
          allowDecimals={false}
          // For the label below the lowest price. The margin has room for the one above the highest.
          padding={{ bottom: 18 }}
          tickFormatter={(minor: number) => formatAmount(minor, currency)}
        />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: chartColors.muted }}
          content={({ active, label }) => {
            const point = active && points.find(({ time }) => time === label)
            return point ? (
              <ChartTip
                title={shortDayText(point.date, today)}
                note={itemBoughtText(point)}
                currency={currency}
                amounts={[{ name: 'Price', amount: point.price, unit: priceUnit }]}
              />
            ) : null
          }}
        />
        {!isOne && (
          <ReferenceLine
            y={highest.price}
            stroke={markColors.highest.chart}
            strokeDasharray="5 4"
            label={{
              ...labelLook,
              value: labelText('Highest', highest.price),
              position: 'insideBottomLeft',
              fill: markColors.highest.chart,
            }}
          />
        )}
        {!isOne && (
          <ReferenceLine
            y={lowest.price}
            stroke={markColors.lowest.chart}
            strokeDasharray="5 4"
            label={{
              ...labelLook,
              value: labelText('Lowest', lowest.price),
              position: 'insideTopLeft',
              fill: markColors.lowest.chart,
            }}
          />
        )}
        <Line
          dataKey="price"
          stroke={chartColors.accent}
          strokeWidth={2}
          dot={{ r: 3, fill: chartColors.accent, strokeWidth: 0 }}
          activeDot={activeDotLook}
          isAnimationActive={false}
        />
        {/* The last is drawn last, over the others when it is one of them. */}
        {(['highest', 'lowest', 'last'] as const).map((mark) => (
          <ReferenceDot
            key={mark}
            x={points.find(({ id }) => id === three[mark].id)!.time}
            y={three[mark].price}
            r={5}
            // Over the points of the line, and under the chosen one.
            zIndex={900}
            fill={markColors[mark].chart}
            stroke={chartColors.card}
            strokeWidth={2}
            label={
              mark === 'last'
                ? {
                    ...labelLook,
                    value: lastText,
                    position: 'right',
                    fill: markColors.last.chart,
                    fontWeight: 600,
                  }
                : undefined
            }
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
