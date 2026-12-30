import { useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import type { RateList } from '@/shared/money/list-rate'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { MarkerNames } from '../logic/marker-text'
import { headerRow, type OpenReceipt } from '../logic/slip'
import { totalCheck } from '../logic/total-check'
import { closeReceipt } from '../utils/receipt-actions'
import { SlipFields } from './slip-fields'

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
  const closeRef = useRef<HTMLButtonElement>(null)

  return (
    <ScrollArea
      role="complementary"
      aria-label="Receipt"
      className="border-b border-edge bg-surface lg:@min-[1000px]/pane:border-r lg:@min-[1000px]/pane:border-b-0"
      contentClassName="@container flex min-h-full flex-col"
    >
      {/* One column beside the grid and on a phone. Above the grid it is wide, and as low as it can be. */}
      <div className="flex flex-auto flex-col gap-2 p-4 @md:gap-1 @md:py-1.5 @xl:grid @xl:grid-cols-[minmax(0,1fr)_230px] @xl:gap-x-4">
        <SlipFields
          row={headerRow(receipt)}
          check={lines && totalCheck(lines, receipt, wallets)}
          today={today}
          wallets={wallets}
          names={names}
          rates={rates}
          onPastGrid={() => closeRef.current?.focus()}
        />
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
