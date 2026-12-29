/** Whether a wallet can move among the active ones, for its two buttons and their commands. */
export function walletMoves(wallets: { id: string; archived: number }[], id: string | undefined) {
  const active = wallets.filter(({ archived }) => !archived)
  const place = active.findIndex((wallet) => wallet.id === id)
  return { canMoveUp: place > 0, canMoveDown: place !== -1 && place < active.length - 1 }
}
