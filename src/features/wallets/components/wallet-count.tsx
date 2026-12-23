import { Scale } from 'lucide-react'
import { useState } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useCountRequest } from '../stores/count-request'
import { requestCount } from '../utils/request-count'
import { CountForm } from './count-form'

interface WalletCountProps {
  wallet: { name: string; currency: CurrencyCode; balance: number }
  onCount: (counted: number) => Promise<void>
}

export function WalletCount({ wallet, onCount }: WalletCountProps) {
  const requests = useCountRequest((state) => state.requests)
  const armed = useCommandStore((state) => state.armed)
  // The requests made before this wallet was shown are not for it.
  const [earlier] = useState(requests)
  const [closedAt, setClosedAt] = useState(earlier)

  if (requests !== closedAt) {
    return (
      <CountForm
        wallet={wallet}
        focusRequest={requests}
        onCount={onCount}
        onClose={() => setClosedAt(requests)}
      />
    )
  }
  return (
    <div>
      {/* It takes the keyboard back from the form, and never when the wallet is first shown. */}
      <Button autoFocus={closedAt !== earlier} onClick={requestCount}>
        <Scale size={14} aria-hidden /> Count {armed && <Kbd shortcut="prefix m" />}
      </Button>
    </div>
  )
}
