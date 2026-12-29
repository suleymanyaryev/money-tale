import { useLiveAnswer } from '@/db/use-live-query'
import { walletUsesQuery } from '@/db/wallets'

/** Undefined until the database has answered for this wallet. */
export function useWalletUses(walletId: string | undefined) {
  const query = walletId === undefined ? undefined : walletUsesQuery(walletId)
  const { rows, isCurrent } = useLiveAnswer(query)
  // The last wallet's row stays until then.
  return isCurrent ? rows?.[0] : undefined
}
