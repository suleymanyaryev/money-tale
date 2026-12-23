import type { CurrencyCode } from '@/shared/money/currencies'
import { signedAmount } from '@/shared/money/amount-text'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import type { MarkerNames } from '../logic/marker-text'
import { rowDetails } from '../logic/row-details'
import { CategoryLabel } from './category-label'
import { ListRow, type ListRowState } from './list-row'

interface DebtRowProps extends ListRowState {
  row: ListedTransaction
  look: CategoryLook | undefined
  names: MarkerNames
  currency: CurrencyCode
  /** Set when all wallets are shown. */
  walletName: string | undefined
}

export function DebtRow({ row, look, names, currency, walletName, ...state }: DebtRowProps) {
  const person = names.people.find(({ id }) => id === row.personIds[0])?.name
  // The title names the person.
  const details = rowDetails(row, { ...names, people: [], categoryName: undefined, walletName })
  return (
    <ListRow id={row.id} {...state}>
      <span className="min-w-0 font-semibold">
        <CategoryLabel
          look={look}
          size={32}
          title={`${row.amount < 0 ? 'To' : 'From'} ${person}`}
          details={details}
        />
      </span>
      <span className="tabular-nums">{signedAmount(row.amount, currency)}</span>
    </ListRow>
  )
}
