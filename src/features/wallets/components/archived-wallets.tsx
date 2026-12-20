import type { CurrencyCode } from '@/shared/money/currencies'
import { WalletList } from './wallet-list'
import type { PricedWallet } from './wallet-row'

interface ArchivedWalletsProps {
  wallets: PricedWallet[]
  mainCurrency: CurrencyCode
}

export function ArchivedWallets({ wallets, mainCurrency }: ArchivedWalletsProps) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-muted">Archived ({wallets.length})</summary>
      <div className="mt-2">
        <WalletList wallets={wallets} mainCurrency={mainCurrency} />
      </div>
    </details>
  )
}
