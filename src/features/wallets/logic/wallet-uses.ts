/** Whether a transaction and whether a receipt header has the wallet, each 1 or 0. */
export interface WalletUses {
  hasTransactions: number
  inHeader: number
}

/** Undefined when the wallet can be deleted. */
export function whyNotDelete({ hasTransactions, inHeader }: WalletUses) {
  if (hasTransactions) {
    return 'Cannot be deleted while it has transactions. Archive it instead.'
  }
  return inHeader ? 'Cannot be deleted while it is in the header of a receipt.' : undefined
}
