import type { ComponentProps, KeyboardEvent } from 'react'
import { matchesShortcut } from '@/shared/commands/shortcut'
import { signedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { Pane } from '@/shared/panes/pane'
import { cn } from '@/shared/lib/cn'
import { matchesTotal } from '../logic/matches-total'
import { useList } from '../stores/list'
import { deleteSelection } from '../utils/delete-selection'
import { BackToList } from './back-to-list'
import { ChangeForm } from './change-form'
import { focusList } from '../utils/focus-list'
import { focusSelection, leaveSelection } from '../utils/select-rows'

interface SelectionPaneProps {
  rows: (Parameters<typeof matchesTotal>[0][number] & { id: string })[]
  /** The wallet the list shows, or all wallets when undefined. */
  walletId: string | undefined
  wallets: Map<string, { currency: CurrencyCode }>
  mainCurrency: CurrencyCode
  categories: ComponentProps<typeof ChangeForm>['categories']
}

function onKeyDown(event: KeyboardEvent) {
  // The suggestions have used it to close.
  if (event.defaultPrevented || !matchesShortcut(event, 'escape')) {
    return
  }
  event.preventDefault()
  focusList()
}

export function SelectionPane({
  rows,
  walletId,
  wallets,
  mainCurrency,
  categories,
}: SelectionPaneProps) {
  const paneOpen = useList((state) => state.paneOpen)
  const { count, net } = matchesTotal(rows, !walletId)
  const currency = walletId ? wallets.get(walletId)!.currency : mainCurrency

  return (
    <Pane
      number={2}
      start={focusSelection}
      className={cn('min-h-0 min-w-0 overflow-auto', !paneOpen && 'hidden lg:block')}
    >
      <BackToList />
      <section
        aria-label="Selection"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="grid content-start gap-4 px-5 pt-4 pb-36 outline-none lg:pb-5"
      >
        <div className="flex flex-wrap items-baseline gap-x-3 border-b border-edge pb-2">
          <h2 className="text-base font-bold">{count.toLocaleString('en-US')} selected</h2>
          <span
            role="group"
            aria-label="Sum"
            className="ml-auto text-right text-xl font-bold tabular-nums"
          >
            {signedAmount(net, currency)}
          </span>
        </div>
        <ChangeForm rows={rows} categories={categories} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void deleteSelection()}>Delete</Button>
          <Button onClick={leaveSelection}>Clear selection</Button>
        </div>
        <p className="text-xs text-muted max-lg:hidden">
          <Kbd shortcut="x" /> selects ·{' '}
          {/* In muted text a key cap longer than one letter is too faint to read. */}
          <span className="text-ink">
            <Kbd shortcut="shift+arrowup" /> <Kbd shortcut="shift+arrowdown" />
          </span>{' '}
          extend · Esc clears ·{' '}
          <span className="text-ink">
            <Kbd shortcut="prefix a" />
          </span>{' '}
          all ·{' '}
          <span className="text-ink">
            <Kbd shortcut="prefix e" />
          </span>{' '}
          change ·{' '}
          <span className="text-ink">
            <Kbd shortcut="prefix d" />
          </span>{' '}
          delete
        </p>
      </section>
    </Pane>
  )
}
