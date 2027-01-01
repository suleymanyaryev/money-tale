import { shortDayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { itemBoughtText } from '../logic/purchase-texts'
import { priceMarks, type ThreePrices } from '../logic/three-prices'
import { MarkDot } from './mark-dot'

const names = { last: 'Last', lowest: 'Lowest', highest: 'Highest' }

export interface ThreePricesCaptionProps {
  three: ThreePrices
  currency: CurrencyCode
  /** What stands after a price, such as `TMT/l`. */
  priceUnit: string
  today: string
}

/** The last, the lowest and the highest price, each with when and where it was. The foot of the card of the chart. */
export function ThreePricesCaption({ three, currency, priceUnit, today }: ThreePricesCaptionProps) {
  return (
    <dl className="grid gap-x-4 gap-y-1.5 border-t border-edge px-4 py-2.5 text-xs sm:grid-cols-3">
      {priceMarks.map((mark) => (
        <div key={mark} className="flex min-w-0 flex-wrap content-start items-baseline gap-x-2">
          <dt className="flex items-baseline gap-1.5 font-semibold">
            <MarkDot mark={mark} />
            {names[mark]}
          </dt>
          <dd className="font-semibold tabular-nums">
            {formatAmount(three[mark].price, currency)} {priceUnit}
          </dd>
          <dd className="basis-full text-muted wrap-anywhere">
            {shortDayText(three[mark].date, today)} · {itemBoughtText(three[mark])}
          </dd>
        </div>
      ))}
    </dl>
  )
}
