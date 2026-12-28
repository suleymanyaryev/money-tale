import type { CurrencyCode } from '@/shared/money/currencies'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import type { RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import type { MarkerNames } from './marker-text'
import { dateRow, missingRateRows, noteRow, tagsRow, type ReadsAsField } from './reads-as-rows'
import type { TransferFields } from './read-transfer'
import { transferRateText } from './transfer-rate'

function exchangeRows({
  toCurrency,
  currency,
  amountIn,
  transferRate,
  rateSource,
}: TransferFields): ReadsAsField[] {
  if (!toCurrency || toCurrency === currency) {
    return []
  }
  return [
    transferAmount(
      'Amount in',
      amountIn,
      toCurrency,
      rateSource === 'typed' ? 'worked out' : 'typed',
    ),
    {
      field: 'Rate',
      value: transferRate ? transferRateText(transferRate) : '—',
      source: (transferRate && rateSource) ?? '',
      origin: transferRate && 'typed',
      muted: !transferRate,
    },
  ]
}

/** Every half stores the rate of its wallet's currency, also when the two amounts give their own. */
const transferRateRows = (
  { fromWalletId, currency, toCurrency, date }: TransferFields,
  rates: RateList,
) => missingRateRows([fromWalletId && currency, toCurrency], date, rates)

const transferAmount = (
  field: string,
  amount: number | undefined,
  currency: CurrencyCode,
  source: string,
): ReadsAsField =>
  amount === undefined
    ? { field, value: 'needed', source: '', warn: true }
    : { field, value: minusOnlyAmount(amount, currency), source, origin: 'typed' }

export function transferRows(
  fields: TransferFields,
  wallets: Named[],
  tags: MarkerNames['tags'],
  rates: RateList,
): ReadsAsField[] {
  const { fromWalletId, toWalletId, amountOut, fee, currency, tagIds, date, dateSource, note } =
    fields
  const exchange = exchangeRows(fields)
  const side = (field: 'From' | 'To', walletId: string | undefined): ReadsAsField => {
    const wallet = wallets.find(({ id }) => id === walletId)
    return wallet
      ? { field, value: wallet.name, source: 'typed', origin: 'typed' }
      : { field, value: 'needed', source: '', warn: true }
  }
  return [
    side('From', fromWalletId),
    side('To', toWalletId),
    transferAmount(exchange.length > 0 ? 'Amount out' : 'Amount', amountOut, currency, 'typed'),
    ...exchange,
    ...transferRateRows(fields, rates),
    fee === undefined
      ? { field: 'Fee', value: '—', source: '', muted: true }
      : {
          field: 'Fee',
          value: minusOnlyAmount(fee, currency),
          source: 'typed',
          origin: 'typed',
        },
    tagsRow(tagIds, tags),
    dateRow(date, dateSource),
    noteRow(note),
  ]
}
