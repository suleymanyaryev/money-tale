import { useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useTakeFocus } from '../hooks/use-take-focus'
import { rejectionKey } from '../logic/cell-value'
import type { RateList } from '@/shared/money/list-rate'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { MarkerNames } from '../logic/marker-text'
import { headerRow, headerRowId, slipFields, type OpenReceipt } from '../logic/slip'
import { totalCheck } from '../logic/total-check'
import { useGrid } from '../stores/grid'
import { closeReceipt } from '../utils/receipt-actions'
import { SlipRow } from './slip-row'
import { TotalCheckPanel } from './total-check-panel'

interface SlipProps {
  receipt: OpenReceipt
  /** The saved lines of the receipt. Undefined until they are read. */
  lines: { walletId: string; amount: number }[] | undefined
  today: string
  /** Every one, archived ones too, because the receipt may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  names: MarkerNames
  rates: RateList
}

export function Slip({ receipt, lines, today, wallets, names, rates }: SlipProps) {
  const rejected = useGrid((state) => state.rejected)
  const closeRef = useRef<HTMLButtonElement>(null)
  useTakeFocus('slip', slipFields[0].id)

  const row = headerRow(receipt)
  const { currency } = wallets.find(({ id }) => id === receipt.walletId)!
  const lists = { currency, rates, today, items: [], categories: [], wallets, ...names }
  const editorLists = { ...lists, wallets: wallets.filter(({ archived }) => !archived) }

  function move(from: number, by: -1 | 1) {
    const next = slipFields[from + by]
    // Past either end comes the grid, which is the last stop of the pane.
    const cell = document.querySelector<HTMLElement>('[aria-label="Just entered"] [tabindex="0"]')
    const target = next ? document.querySelector<HTMLElement>(`#${next.id}`) : cell
    ;(target ?? closeRef.current)?.focus()
  }

  const fieldsOf = (inCheck: boolean) =>
    slipFields
      .filter((slipField) => 'inCheck' in slipField === inCheck)
      .map((slipField) => (
        <SlipRow
          key={slipField.id}
          slipField={slipField}
          row={row}
          lists={lists}
          editorLists={editorLists}
          last={slipField === slipFields.at(-1)}
          onMove={(by) => move(slipFields.indexOf(slipField), by)}
        />
      ))

  return (
    <ScrollArea
      role="complementary"
      aria-label="Receipt"
      className="border-b border-edge bg-surface lg:@min-[1000px]/pane:border-r lg:@min-[1000px]/pane:border-b-0"
      contentClassName="@container flex min-h-full flex-col"
    >
      {/* One column beside the grid and on a phone. Above the grid it is wide, and as low as it can be. */}
      <div className="flex flex-auto flex-col gap-2 p-4 @md:gap-1 @md:py-1.5 @xl:grid @xl:grid-cols-[minmax(0,1fr)_230px] @xl:gap-x-4">
        <div className="grid gap-2 border-field @md:grid-cols-2 @md:gap-x-4 @md:gap-y-1 @xl:row-span-2 @xl:content-start @xl:border-r-2 @xl:border-dashed @xl:pr-4 @3xl:grid-cols-3">
          {fieldsOf(false)}
        </div>
        <TotalCheckPanel check={lines && totalCheck(lines, receipt, wallets)} currency={currency}>
          {fieldsOf(true)}
        </TotalCheckPanel>
        <div className="grid gap-2 empty:hidden @xl:col-span-2 @xl:row-start-3">
          {slipFields.map(({ field }) => {
            const reason = rejected[rejectionKey(headerRowId, field)]?.reason
            return (
              reason && (
                <p key={field} role="status" className="text-xs font-semibold text-danger">
                  Not kept: {reason}
                </p>
              )
            )
          })}
        </div>
        <Button
          ref={closeRef}
          className="mt-auto justify-center lg:@md:min-h-6.5"
          onClick={() => void closeReceipt()}
        >
          Close receipt <Kbd shortcut="prefix r" /> <KeyPill command="receipt" />
        </Button>
      </div>
    </ScrollArea>
  )
}
