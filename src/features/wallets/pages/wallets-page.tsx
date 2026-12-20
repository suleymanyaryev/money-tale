import { Link } from '@tanstack/react-router'
import { ArrowLeft, Plus } from 'lucide-react'
import { ratesValidOnQuery } from '@/db/rates'
import { moveWallet, saveWallet, walletsQuery } from '@/db/wallets'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { useToday } from '@/shared/date/today'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { Amount } from '../components/amount'
import { WalletList } from '../components/wallet-list'
import { WalletPane } from '../components/wallet-pane'
import { walletsTotal } from '../logic/wallet-total'
import { useChosenWallet } from '../stores/chosen-wallet'
import { archiveWithUndo, bringBack, deleteWithUndo } from '../utils/wallet-actions'

export function WalletsPage() {
  const wallets = useLiveQuery(walletsQuery)
  const today = useToday()
  const rates = useLiveQuery(ratesValidOnQuery(today))
  const main = useMainCurrency()
  const chosenId = useChosenWallet((state) => state.chosen)
  if (!wallets || !rates || !main) return null

  const { total, values, missing } = walletsTotal(wallets, rates, main.code)
  const priced = wallets.map((wallet, index) => ({ ...wallet, ...values[index] }))
  const shown = priced.filter(({ archived }) => !archived)
  const folded = priced.filter(({ archived }) => archived)
  const wallet = wallets.find(({ id }) => id === chosenId)
  // A wallet deleted in another tab is no longer chosen.
  const chosen = wallet || chosenId === 'new' ? chosenId : undefined
  const place = shown.findIndex(({ id }) => id === chosen)

  return (
    <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <section
        aria-label="Wallets"
        className={cn(
          'overflow-auto border-edge bg-sunk p-3.5 lg:block lg:border-r',
          chosen && 'hidden',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Wallets</h1>
          <Button onClick={() => useChosenWallet.setState({ chosen: 'new' })}>
            <Plus size={14} aria-hidden /> New <Kbd shortcut="n" />
          </Button>
        </div>
        <p className="mt-3 text-2xl font-bold" aria-label="Total">
          <Amount minor={total} currency={main.code} />
        </p>
        {missing.length > 0 && (
          <p className="text-sm text-caution">
            {missing.join(', ')} not included, no rate.{' '}
            <Link to="/settings" className="text-anchor underline">
              Add a rate
            </Link>
          </p>
        )}
        {shown.length === 0 ? (
          <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
            <p className="font-semibold">No wallets yet</p>
            <p className="mt-1 text-muted">Press N to add cash, a card or an envelope.</p>
          </div>
        ) : (
          <div className="mt-3">
            <WalletList wallets={shown} mainCurrency={main.code} />
          </div>
        )}
        {folded.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-muted">Archived ({folded.length})</summary>
            <div className="mt-2">
              <WalletList wallets={folded} mainCurrency={main.code} />
            </div>
          </details>
        )}
      </section>

      <section
        aria-label="Wallet"
        className={cn(
          'overflow-auto p-5 lg:p-8',
          !chosen && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {chosen ? (
          <>
            <Button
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
              onMove={(direction) => void moveWallet(wallet!.id, direction)}
              onArchive={() => void archiveWithUndo(wallet!.id)}
              onBringBack={() => void bringBack(wallet!.id)}
              onDelete={() => void deleteWithUndo(wallet!.id)}
              onSave={async (draft) => {
                const id = await saveWallet({ ...draft, id: wallet?.id })
                useChosenWallet.setState({ chosen: id })
              }}
            />
          </>
        ) : (
          'Choose a wallet, or press N to add one.'
        )}
      </section>
    </div>
  )
}
