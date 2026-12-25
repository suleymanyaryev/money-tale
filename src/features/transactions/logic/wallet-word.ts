import type { CurrencyCode } from '@/shared/money/currencies'
import { oneWord } from '@/shared/names/one-word'
import { typedCategoryOrWallet } from './typed-name'
import type { Wallet } from './wallet'

interface Lists {
  wallets: Wallet[]
  /** With none, a wallet is neither shown nor missing. */
  walletInUseId?: string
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
export function readWalletWord(
  text: string,
  { currency, wallets, walletInUseId }: Lists & { currency: CurrencyCode },
  row: { walletId?: string },
): WalletReading {
  const words = text.split(/\s+/).filter(Boolean)
  const [typed, second] = words.filter((word) => word.startsWith('$'))
  if (second) {
    return { ok: false, reason: 'Only one wallet goes here.' }
  }
  if (typed === '$') {
    return { ok: false, reason: 'Type a wallet name after $.' }
  }
  let walletId = walletInUseId === row.walletId ? undefined : walletInUseId
  if (typed) {
    // The row may keep a wallet that is archived.
    const known = wallets.filter(({ id, archived }) => !archived || id === row.walletId)
    const { id, reason } = typedCategoryOrWallet(
      'wallet',
      known,
      typed.slice(1).replaceAll('_', ' '),
      typed,
    )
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
