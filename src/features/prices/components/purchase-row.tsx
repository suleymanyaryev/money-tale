import { Fragment, type KeyboardEvent } from 'react'
import { shortDayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { quantityText, type Unit } from '@/shared/quantity/quantity'
import type { PricedPurchase } from '../logic/priced-purchase'
import { boughtText } from '../logic/purchase-texts'
import type { PriceMark } from '../logic/three-prices'
import { MarkDot } from './mark-dot'

interface PurchaseRowProps {
  id: string
  purchase: PricedPurchase
  /** Which of the three prices it has. */
  marks: PriceMark[]
  units: Unit[]
  currency: CurrencyCode
  /** What stands after the price, such as `TMT/l`. */
  priceUnit: string
  today: string
  /** Whether it is the list's one Tab stop. */
  tabbable: boolean
  onFocus: () => void
  onKeyDown: (event: KeyboardEvent) => void
  onOpen: () => void
}

/** One line of four columns, which the list lines up. On a phone two lines. */
export function PurchaseRow({
  purchase,
  marks,
  units,
  currency,
  priceUnit,
  today,
  tabbable,
  onOpen,
  ...props
}: PurchaseRowProps) {
  const { date, itemName, price, fullPrice } = purchase
  return (
    <button
      type="button"
      data-purchase
      tabIndex={tabbable ? 0 : -1}
      onClick={(event) => {
        // Safari does not focus a button when it is clicked.
        event.currentTarget.focus()
        onOpen()
      }}
      className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 px-1.5 py-1.5 text-left -outline-offset-2 hover:bg-tint lg:col-span-full lg:grid-cols-subgrid lg:py-1"
      {...props}
    >
      <span className="whitespace-nowrap text-muted tabular-nums">
        {shortDayText(date, today)}
        {marks.map((mark) => (
          <Fragment key={mark}>
            {' '}
            <span role="img" aria-label={mark} className="ml-0.5 lg:hidden">
              <MarkDot mark={mark} />
            </span>
          </Fragment>
        ))}
      </span>{' '}
      <span className="col-span-full row-start-2 flex min-w-0 text-xs text-muted lg:contents lg:text-sm">
        <span className="flex min-w-0 items-baseline gap-1.5 lg:col-start-2 lg:row-start-1">
          <span className="truncate lg:text-ink">
            {itemName && <b className="font-semibold">{itemName} · </b>}
            {boughtText(purchase)}
          </span>
          {marks.map((mark) => (
            <Fragment key={mark}>
              {' '}
              <span className="flex shrink-0 items-baseline gap-1 rounded-full border border-edge px-1.5 text-[11px] text-muted max-lg:hidden">
                <MarkDot mark={mark} />
                {mark}
              </span>
            </Fragment>
          ))}
        </span>
        <span className="whitespace-pre lg:hidden"> · </span>{' '}
        <span className="max-w-2/3 shrink-0 truncate tabular-nums lg:col-start-3 lg:row-start-1 lg:max-w-none lg:text-right">
          x{quantityText(purchase, units)}
        </span>
      </span>{' '}
      <span className="text-right text-muted tabular-nums lg:col-start-4 lg:row-start-1">
        {fullPrice !== undefined && (
          <>
            <s>
              <span className="sr-only">before discount </span>
              {formatAmount(fullPrice, currency)}
            </s>{' '}
          </>
        )}
        <b className="text-ink">{formatAmount(price, currency)}</b> {priceUnit}
      </span>
    </button>
  )
}
