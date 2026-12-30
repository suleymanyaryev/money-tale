import type { CurrencyCode } from '@/shared/money/currencies'
import type { Share } from '../logic/chosen'
import { DetailList } from './detail-list'
import type { DetailRowProps } from './detail-row'
import { ShareRow } from './share-row'

interface ShareListProps {
  title: string
  /** With none the list is left out. */
  shares: Share[]
  currency: CurrencyCode
  /** What the row of a share needs to be walked by the arrow keys. */
  rowOf: (share: Share) => Omit<DetailRowProps, 'onOpen' | 'className' | 'children'>
  /** Narrows the report to an item or a shop. */
  onNarrow: (id: string) => void
}

/** The items or the shops of a category. */
export function ShareList({ title, shares, currency, rowOf, onNarrow }: ShareListProps) {
  if (shares.length === 0) {
    return null
  }
  const largest = Math.max(...shares.map(({ amount }) => amount))
  return (
    <DetailList title={title}>
      {shares.map((share) => {
        const { id } = share
        return (
          <li key={id}>
            <ShareRow
              share={share}
              largest={largest}
              currency={currency}
              // No filter says "none".
              onOpen={id === null ? undefined : () => onNarrow(id)}
              {...rowOf(share)}
            />
          </li>
        )
      })}
    </DetailList>
  )
}
