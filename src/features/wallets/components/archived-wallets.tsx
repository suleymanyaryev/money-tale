import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { WalletList } from './wallet-list'
import type { PricedWallet } from './wallet-row'

interface ArchivedWalletsProps {
  wallets: PricedWallet[]
  mainCurrency: CurrencyCode
}

export function ArchivedWallets({ wallets, mainCurrency }: ArchivedWalletsProps) {
  return (
    <details id="archived-wallets" className="mt-3">
      <summary className="cursor-pointer text-muted">
        <span className="relative">
          Archived ({wallets.length}) <KeyPill command="archived-wallets" />
        </span>
      </summary>
      <div className="mt-2">
        <WalletList wallets={wallets} mainCurrency={mainCurrency} />
      </div>
    </details>
  )
}
