import { ArrowLeft, Plus } from 'lucide-react'
import { debtBalancesQuery } from '@/db/debts'
import { ratesValidOnQuery } from '@/db/rates'
import { saveWallet, walletsQuery } from '@/db/wallets'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { moveToPaneOnceShown } from '@/shared/panes/pane-moves'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useCommandStore } from '@/shared/commands/commands'
import { Amount } from '../components/amount'
import { ArchivedWallets } from '../components/archived-wallets'
import { DebtTotalsLink } from '../components/debt-totals-link'
import { MissingRates } from '../components/missing-rates'
import { NoWallets } from '../components/no-wallets'
import { WalletList } from '../components/wallet-list'
import { WalletPane } from '../components/wallet-pane'
import { debtTotals } from '../logic/debt-totals'
import { walletsTotal } from '../logic/wallet-total'
import { useChosenWallet } from '../stores/chosen-wallet'
import {
  archiveWithUndo,
  bringBack,
  countWithUndo,
  deleteWithUndo,
  move,
} from '../utils/wallet-actions'

export function WalletsPage() {
  const wallets = useLiveQuery(walletsQuery)
  const debts = useLiveQuery(debtBalancesQuery)
  const today = useToday()
  const rates = useLiveQuery(ratesValidOnQuery(today))
  const main = useMainCurrency()
  const chosenId = useChosenWallet((state) => state.chosen)
  const armed = useCommandStore((state) => state.armed)
  if (!wallets || !debts || !rates || !main) {
    return null
  }

  const { total, values, missing } = walletsTotal(wallets, rates, main.code)
  const priced = wallets.map((wallet, index) => ({ ...wallet, ...values[index] }))
  const shown = priced.filter(({ archived }) => !archived)
  const folded = priced.filter(({ archived }) => archived)
  const wallet = wallets.find(({ id }) => id === chosenId)
  // A wallet deleted in another tab is no longer chosen.
  const chosen = wallet || chosenId === 'new' ? chosenId : undefined
  const place = shown.findIndex(({ id }) => id === chosen)

  return (
    <Panes entry={1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', chosen && 'hidden lg:block')}
        >
          <section
            aria-label="Wallets"
            className="h-full overflow-auto border-edge bg-sunk p-3.5 lg:border-r"
          >
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">Wallets</h1>
              <Button onClick={() => useChosenWallet.setState({ chosen: 'new' })}>
                <Plus size={14} aria-hidden /> New {armed && <Kbd shortcut="prefix n" />}
              </Button>
            </div>
            <p className="mt-3 text-2xl font-bold" aria-label="Total">
              <Amount minor={total} currency={main.code} />
            </p>
            {missing.length > 0 && <MissingRates currencies={missing} />}
            {debts.length > 0 && (
              <DebtTotalsLink
                totals={debtTotals(debts, rates, main.code)}
                mainCurrency={main.code}
              />
            )}
            {shown.length === 0 ? (
              <NoWallets />
            ) : (
              <div className="mt-3">
                <WalletList wallets={shown} mainCurrency={main.code} />
              </div>
            )}
            {folded.length > 0 && <ArchivedWallets wallets={folded} mainCurrency={main.code} />}
          </section>
        </Pane>

        <Pane
          number={2}
          usable={chosen !== undefined}
          start={focusFirstControl}
          className={cn('min-h-0 min-w-0', !chosen && 'hidden lg:block')}
        >
          <section
            aria-label="Wallet"
            className={cn(
              'h-full overflow-auto p-5 lg:p-8',
              !chosen && 'grid place-content-center text-muted',
            )}
          >
            {chosen ? (
              <>
                <Button
                  data-phone-back
                  className="mb-4 lg:hidden"
                  onClick={() => useChosenWallet.setState({ chosen: undefined })}
                >
                  <ArrowLeft size={14} aria-hidden /> Wallets
                </Button>
                <WalletPane
                  key={wallet?.id ?? 'new'}
                  wallet={wallet}
                  mainCurrency={main.code}
                  canMoveUp={place > 0}
                  canMoveDown={place !== -1 && place < shown.length - 1}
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
                    useChosenWallet.setState({ chosen: id })
                  }}
                />
              </>
            ) : (
              <p>
                Choose a wallet, or press <Kbd shortcut="prefix n" /> to add one.
              </p>
            )}
          </section>
        </Pane>
      </div>
    </Panes>
  )
}
