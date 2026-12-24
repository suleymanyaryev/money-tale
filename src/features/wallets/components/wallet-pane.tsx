import { ArchiveRestore } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { Amount } from './amount'
import { WalletCount } from './wallet-count'
import { WalletForm, type WalletFormProps } from './wallet-form'

interface WalletPaneProps extends WalletFormProps {
  /** Missing for a new wallet. */
  wallet?: WalletFormProps['wallet'] & { balance: number; archived?: number }
  onBringBack?: () => void
  onCount?: (counted: number) => Promise<void>
}

/** Give it a new `key` for each wallet, so that the fields start again. */
export function WalletPane({ onBringBack, onCount, ...formProps }: WalletPaneProps) {
  const { wallet } = formProps
  if (!wallet?.archived) {
    return (
      <div className="grid max-w-md gap-5">
        <div>
          <h2 className="text-lg font-bold">{wallet?.name ?? 'New wallet'}</h2>
          {wallet && (
            <p className="mt-1 text-3xl font-bold">
              <Amount minor={wallet.balance} currency={wallet.currency} />
            </p>
          )}
        </div>
        {wallet && onCount && <WalletCount wallet={wallet} onCount={onCount} />}
        <WalletForm {...formProps} />
      </div>
    )
  }
  return (
    <div className="grid max-w-md gap-5">
      <div>
        <h2 className="text-lg font-bold">{wallet.name}</h2>
        <p className="mt-1 text-muted">Archived. It keeps its name and history.</p>
      </div>
      <div>
        <Button primary onClick={onBringBack}>
          <ArchiveRestore size={14} aria-hidden /> Bring back{' '}
          <KeyPill command="bring-wallet-back" />
        </Button>
      </div>
    </div>
  )
}
