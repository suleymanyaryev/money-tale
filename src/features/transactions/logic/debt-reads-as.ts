import { debtCategory } from '@/shared/category/built-in-categories'
import { formatAmount } from '@/shared/money/money'
import type { RateList } from '@/shared/money/list-rate'
import { peopleText, type MarkerNames } from './marker-text'
import { shownOriginalAmount } from './original-amount'
import type { QuickLineReading } from './quick-line'
import {
  dateRow,
  missingRateRows,
  noteRow,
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
  const value = `${formatAmount(amount, currency)} ${currency}`
  if (!direction) {
    return { field: 'Amount', value, source: 'needs a sign, + or -', warn: true }
  }
  const { field, side } = directionTexts[direction]
  return {
    field: personName ? `${field} ${side} ${personName}` : field,
    value,
    source: 'typed',
  }
}

export function debtRows(
  fields: NonNullable<QuickLineReading['fields']>,
  wallets: { id: string; name: string }[],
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
    { field: 'Category', value: debtCategory.name, source: 'typed' },
    {
      field: 'Person',
      value: peopleText(personIds, people) || 'needed',
      source: second ? 'only one' : personSource,
      warn: !person || second !== undefined,
    },
    debtAmountRow(fields, second ? undefined : person),
    {
      field: 'Wallet',
      value: wallets.find(({ id }) => id === walletId)?.name ?? '—',
      source: walletSource === 'typed' ? 'typed, this line' : readsAsSources[walletSource],
    },
    ...missingRateRows([currency], date, rates),
    ...(originalAmount === null
      ? []
      : [{ field: 'Original amount', value: shownOriginalAmount(fields.values), source: 'typed' }]),
    tagsRow(tagIds, tags),
    dateRow(date, dateSource),
    noteRow(note),
  ]
}
