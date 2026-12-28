import { Scale } from 'lucide-react'
import { useState } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { useCountRequest } from '../stores/count-request'
import { requestCount } from '../utils/request-count'
import { CountForm } from './count-form'

interface WalletCountProps {
  wallet: { name: string; currency: CurrencyCode; balance: number }
  onCount: (counted: number) => Promise<void>
}

export function WalletCount({ wallet, onCount }: WalletCountProps) {
  const requests = useCountRequest((state) => state.requests)
  // The requests made before this wallet was shown are not for it.
  const [earlier] = useState(requests)
  const [closedAt, setClosedAt] = useState(earlier)

  if (requests !== closedAt) {
    return (
      <CountForm
        wallet={wallet}
        focusRequest={requests}
        onCount={async (counted) => {
          await onCount(counted)
          setClosedAt(requests)
        }}
        onClose={() => setClosedAt(requests)}
      />
    )
  }
  return (
    <div>
      {/* It takes the keyboard back from the form, and never when the wallet is first shown. */}
      <Button autoFocus={closedAt !== earlier} onClick={requestCount}>
        <Scale size={14} aria-hidden /> Count <KeyPill command="count-wallet" />
      </Button>
    </div>
  )
}
