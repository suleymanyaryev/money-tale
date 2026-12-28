import type { CurrencyCode } from '@/shared/money/currencies'
import type { Named } from '@/shared/names/named'
import type { GridRow, ShownInMore } from './cell-value'
import { tagsText } from './marker-text'
import { onlyInMore, readMoreWords, readOriginalOrDate } from './more-words'
import { originalAmountWord } from './original-amount'
import type { Wallet } from './wallet'
import { walletWord } from './wallet-word'

interface Lists extends ShownInMore {
  currency: CurrencyCode
  today: string
  wallets: Wallet[]
  tags: Named[]
}

export const debtMoreText = (row: GridRow, { enteredDate, folded = [], tags, ...wallets }: Lists) =>
  [
    walletWord(row.walletId, wallets),
    folded.includes('tags') && tagsText(row.tagIds, tags),
    originalAmountWord(row),
    row.date !== enteredDate && `date:${row.date}`,
    folded.includes('note') && row.note && `; ${row.note}`,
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
        reason: onlyInMore([
          '$',
          lists.folded?.includes('tags') && '#',
          'orig:',
          'date:',
          lists.folded?.includes('note') && ';',
        ]),
      },
  )
