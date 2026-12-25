import type { CurrencyCode } from '@/shared/money/currencies'
import type { GridRow } from './cell-value'
import { readMoreWords, readOriginalOrDate } from './more-words'
import { originalAmountWord } from './original-amount'
import type { Wallet } from './wallet'
import { walletWord } from './wallet-word'

interface Lists {
  currency: CurrencyCode
  today: string
  enteredDate?: string
  wallets: Wallet[]
  walletInUseId?: string
  folded?: boolean
}

export const debtMoreText = (row: GridRow, { enteredDate, folded, ...wallets }: Lists) =>
  [
    walletWord(row.walletId, wallets),
    originalAmountWord(row),
    row.date !== enteredDate && `date:${row.date}`,
    folded && row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')

/** A missing `orig:` removes the original amount, and a missing date keeps the day. */
export const readDebtMore = (typed: string, lists: Lists) =>
  readMoreWords(
    typed.split(/\s+/).filter(Boolean),
    { originalAmount: null, originalCurrency: null },
    (word, earlier) =>
      readOriginalOrDate(word, earlier, lists) ?? {
        ok: false,
        reason: lists.folded
          ? 'Only $, orig:, date: and ; go in More.'
          : 'Only $, orig: and date: go in More.',
      },
  )
