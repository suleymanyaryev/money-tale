import { debtCategory } from '@/shared/category/built-in-categories'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import type { RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import { peopleText, type MarkerNames } from './marker-text'
import type { QuickLineReading } from './quick-line'
import {
  dateRow,
  missingRateRows,
  noteRow,
  originalAmountRow,
  originOf,
  readsAsSources,
  tagsRow,
  type ReadsAsField,
} from './reads-as-rows'

const directionTexts = {
  out: { field: 'Money out', side: 'to' },
  in: { field: 'Money in', side: 'from' },
}

function debtAmountRow(
  { currency, values: { amount, direction } }: NonNullable<QuickLineReading['fields']>,
  personName: string | undefined,
): ReadsAsField {
  if (amount === undefined) {
    return { field: 'Amount', value: 'needed', source: '', warn: true }
  }
  const value = minusOnlyAmount(amount, currency)
  if (!direction) {
    return { field: 'Amount', value, source: 'needs a sign, + or -', origin: 'typed', warn: true }
  }
  const { field, side } = directionTexts[direction]
  return {
    field: personName ? `${field} ${side} ${personName}` : field,
    value,
    source: 'typed',
    origin: 'typed',
  }
}

export function debtRows(
  fields: NonNullable<QuickLineReading['fields']>,
  wallets: Named[],
  { people, tags }: MarkerNames,
  rates: RateList,
): ReadsAsField[] {
  const {
    currency,
    values: { personIds, walletId, tagIds, date, note, originalAmount },
    sources: { walletSource, dateSource },
  } = fields
  const [person, second] = personIds.map((wanted) => people.find(({ id }) => id === wanted)?.name)
  const personSource = person ? 'typed' : ''
  return [
    { field: 'Category', value: debtCategory.name, source: 'typed', origin: 'typed' },
    {
      field: 'Person',
      value: peopleText(personIds, people) || 'needed',
      source: second ? 'only one' : personSource,
      origin: person ? 'typed' : undefined,
      list: 'person',
      warn: !person || second !== undefined,
    },
    debtAmountRow(fields, second ? undefined : person),
    {
      field: 'Wallet',
      value: wallets.find(({ id }) => id === walletId)?.name ?? '—',
      source: walletSource === 'typed' ? 'typed, this line' : readsAsSources[walletSource],
      origin: originOf(walletSource),
    },
    ...missingRateRows([currency], date, rates),
    ...(originalAmount === null ? [] : [originalAmountRow(fields.values)]),
    tagsRow(tagIds, tags),
    dateRow(date, dateSource),
    noteRow(note),
  ]
}
