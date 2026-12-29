import { Plus } from 'lucide-react'
import { debtBalancesQuery } from '@/db/debts'
import { ratesQuery } from '@/db/rates'
import { saveWallet, walletsQuery } from '@/db/wallets'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { BackToList } from '@/shared/panes/back-to-list'
import { Pane } from '@/shared/panes/pane'
import { moveToPaneOnceShown } from '@/shared/panes/pane-moves'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { KeyPill } from '@/shared/commands/key-pill'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { Amount } from '../components/amount'
import { ArchivedWallets } from '../components/archived-wallets'
import { DebtTotalsLink } from '../components/debt-totals-link'
import { MissingRates } from '../components/missing-rates'
import { NoWallets } from '../components/no-wallets'
import { WalletList } from '../components/wallet-list'
import { WalletPane } from '../components/wallet-pane'
import { useWalletUses } from '../hooks/use-wallet-uses'
import { debtTotals } from '../logic/debt-totals'
import { walletMoves } from '../logic/wallet-moves'
import { walletsTotal } from '../logic/wallet-total'
import { useChosenWallet } from '../stores/chosen-wallet'
import {
  archiveWithUndo,
  bringBack,
  countWithUndo,
  deleteWithUndo,
  move,
} from '../utils/wallet-actions'
import { chooseWallet } from '../utils/choose-wallet'

export function WalletsPage() {
  const wallets = useLiveQuery(walletsQuery)
  const debts = useLiveQuery(debtBalancesQuery)
  const today = useToday()
  const listedRates = useLiveQuery(ratesQuery)
  const main = useMainCurrency()
  const chosenId = useChosenWallet((state) => state.chosen)
  const uses = useWalletUses(chosenId)
  if (!wallets || !debts || !listedRates || !main) {
    return null
  }

  const rates = { main: main.code, entries: listedRates }
  const { total, values, missing } = walletsTotal(wallets, rates, today)
  const priced = wallets.map((wallet, index) => ({ ...wallet, ...values[index] }))
  const shown = priced.filter(({ archived }) => !archived)
  const folded = priced.filter(({ archived }) => archived)
  const wallet = wallets.find(({ id }) => id === chosenId)
  // A wallet deleted in another tab is no longer chosen.
  const chosen = wallet || chosenId === 'new' ? chosenId : undefined
  const { canMoveUp, canMoveDown } = walletMoves(wallets, chosen)

  return (
    // The empty form is where a new wallet is typed, also when its command opened the page.
    <Panes entry={chosen === 'new' ? 2 : 1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          name="list"
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', chosen && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Wallets"
            className="h-full border-edge bg-sunk lg:border-r"
            contentClassName="p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">Wallets</h1>
              <Button onClick={() => chooseWallet('new')}>
                <Plus size={14} aria-hidden /> New{' '}
                <KeyPill command="new-wallet" place="leftCorner" />
              </Button>
            </div>
            <p className="mt-3 text-2xl font-bold" aria-label="Total">
              <Amount minor={total} currency={main.code} />
            </p>
            {missing.length > 0 && <MissingRates currencies={missing} />}
            {debts.length > 0 && (
              <DebtTotalsLink totals={debtTotals(debts, rates, today)} mainCurrency={main.code} />
            )}
            {shown.length === 0 ? (
              <NoWallets />
            ) : (
              <div className="mt-3">
                <WalletList wallets={shown} mainCurrency={main.code} />
              </div>
            )}
            {folded.length > 0 && <ArchivedWallets wallets={folded} mainCurrency={main.code} />}
          </ScrollArea>
        </Pane>

        <Pane
          number={2}
          name="form"
          usable={chosen !== undefined}
          start={focusFirstControl}
          className={cn('min-h-0 min-w-0', !chosen && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Wallet"
            className="h-full"
            contentClassName={cn(
              'p-5 lg:p-8',
              !chosen && 'grid min-h-full place-content-center text-muted',
            )}
          >
            {chosen ? (
              <>
                <BackToList label="Wallets" onClick={() => chooseWallet(undefined)} />
                <WalletPane
                  key={wallet?.id ?? 'new'}
                  wallet={wallet}
                  mainCurrency={main.code}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  uses={uses}
                  onMove={(direction) => void move(wallet!.id, direction)}
                  onArchive={() => void archiveWithUndo(wallet!.id)}
                  onCount={(counted) => countWithUndo(wallet!, counted)}
                  onBringBack={() => void bringBack(wallet!.id)}
                  onDelete={() => void deleteWithUndo(wallet!.id)}
                  onSave={async (draft) => {
                    const id = await saveWallet({ ...draft, id: wallet?.id })
                    if (id !== chosen) {
                      // The form of the new wallet takes the place of the empty one.
                      moveToPaneOnceShown(2)
                    }
                    chooseWallet(id)
                  }}
                />
              </>
            ) : (
              <p>
                Choose a wallet, or press <Kbd shortcut="prefix n" /> to add one.
              </p>
            )}
          </ScrollArea>
        </Pane>
      </div>
    </Panes>
  )
}
