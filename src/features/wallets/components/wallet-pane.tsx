import { ArchiveRestore } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { WalletForm, type WalletFormProps } from './wallet-form'

interface WalletPaneProps extends WalletFormProps {
  /** Missing for a new wallet. */
  wallet?: WalletFormProps['wallet'] & { archived?: number }
  onBringBack?: () => void
}

/** Give it a new `key` for each wallet, so that the fields start again. */
export function WalletPane({ onBringBack, ...formProps }: WalletPaneProps) {
  const { wallet } = formProps
  if (!wallet?.archived) {
    return <WalletForm {...formProps} />
  }
  return (
    <div className="grid max-w-md gap-5">
      <div>
        <h2 className="text-lg font-bold">{wallet.name}</h2>
        <p className="mt-1 text-muted">Archived. It keeps its name and history.</p>
      </div>
      <div>
        <Button primary onClick={onBringBack}>
          <ArchiveRestore size={14} aria-hidden /> Bring back
        </Button>
      </div>
    </div>
  )
}
