import { Link } from '@tanstack/react-router'
import { KeyPill } from '@/shared/commands/key-pill'

interface LastPriceValueProps {
  /** Empty with nothing to compare. */
  text: string
  itemId: string
  productId: string | null
}

export function LastPriceValue({ text, itemId, productId }: LastPriceValueProps) {
  return (
    <span className="flex flex-wrap gap-x-3">
      {text && <span className="max-w-full truncate text-muted">{text}</span>}
      <Link
        to="/prices"
        search={{ item: itemId, product: productId ?? undefined }}
        // The arrows move through the fields, and the key opens it from any of them.
        tabIndex={-1}
        className="relative shrink-0 pr-2 text-anchor underline"
      >
        Price history <KeyPill command="transaction-prices" place="right" />
      </Link>
    </span>
  )
}
