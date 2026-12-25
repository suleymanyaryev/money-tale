import type { CurrencyCode } from '@/shared/money/currencies'
import { oneWord } from '@/shared/names/one-word'
import type { ShownInMore } from './cell-value'
import { typedCategoryOrWallet } from './typed-name'
import type { Wallet } from './wallet'

interface Lists extends Pick<ShownInMore, 'walletInUseId'> {
  wallets: Wallet[]
}

/** The wallet of a row in its More cell. Empty for the wallet in use, and for one deleted since. */
export function walletWord(walletId: string, { wallets, walletInUseId }: Lists) {
  const wallet = wallets.find(({ id }) => id === walletId)
  const isOther = walletInUseId !== undefined && walletId !== walletInUseId
  return wallet && isOther ? `$${oneWord(wallet.name)}` : ''
}

type WalletReading =
  | {
      ok: true
      /** The text without the wallet. */
      rest: string
      change: { walletId?: string }
      /** Of the wallet the row goes to, which the other words are read in. */
      currency: CurrencyCode
    }
  | { ok: false; reason: string }

/**
 * A missing wallet is the one in use. It is no change to a row that is in it, so that an unsaved row
 * goes on following the wallet at the top.
 */
export const missingWallet = (walletId: string | undefined, { walletInUseId }: Lists) =>
  walletInUseId === walletId ? undefined : walletInUseId

/**
 * Two names may differ only in `_` and a space, and then both are the same word. It is the wallet
 * that the row has, as the More cell wrote it.
 */
export function readWalletName(
  typed: string,
  wallets: Wallet[],
  ownId: string | undefined,
): { id: string; reason?: undefined } | { id?: undefined; reason: string } {
  if (typed === '$') {
    return { reason: 'Type a wallet name after $.' }
  }
  const same = wallets.filter(
    ({ name }) => `$${oneWord(name)}`.toLowerCase() === typed.toLowerCase(),
  )
  const found = same.find(({ id }) => id === ownId) ?? same[0]
  if (same.length > 1 && found!.id !== ownId) {
    return { reason: `${typed} is ${same.map(({ name }) => name).join(' or ')}.` }
  }
  return found
    ? { id: found.id }
    : typedCategoryOrWallet('wallet', wallets, typed.slice(1).replaceAll('_', ' '), typed)
}

export function readWalletWord(
  text: string,
  lists: Lists & { currency: CurrencyCode },
  row: { walletId?: string },
): WalletReading {
  const words = text.split(/\s+/).filter(Boolean)
  const [typed, second] = words.filter((word) => word.startsWith('$'))
  if (second) {
    return { ok: false, reason: 'Only one wallet goes here.' }
  }
  const { currency, wallets } = lists
  let walletId = missingWallet(row.walletId, lists)
  if (typed) {
    // The row may keep a wallet that is archived.
    const known = wallets.filter(({ id, archived }) => !archived || id === row.walletId)
    const { id, reason } = readWalletName(typed, known, row.walletId)
    if (id === undefined) {
      return { ok: false, reason }
    }
    walletId = id
  }
  return {
    ok: true,
    rest: words.filter((word) => word !== typed).join(' '),
    change: { ...(walletId && { walletId }) },
    currency: wallets.find(({ id }) => id === walletId)?.currency ?? currency,
  }
}
