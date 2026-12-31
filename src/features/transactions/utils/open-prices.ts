import type { useNavigate } from '@tanstack/react-router'
import { markChosen } from './choose-transaction'

/** By its address, as the prices feature imports this one. */
export function openPrices(
  navigate: ReturnType<typeof useNavigate>,
  { id, itemId, productId }: { id: string; itemId: string; productId: string | undefined },
) {
  // A row may have the keyboard and not be chosen. Back comes to the chosen one.
  markChosen(id)
  void navigate({ to: '/prices', search: { item: itemId, product: productId } })
}
