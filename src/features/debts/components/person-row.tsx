import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { ListRow } from '@/shared/panes/list-row'
import { balanceWords } from '../logic/balance-words'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'
import { choosePerson } from '../utils/choose-person'

interface PersonRowProps {
  person: PersonWithDebts
  tabbable: boolean
  onKeyDown: (event: KeyboardEvent) => void
}

export function PersonRow({ person: { id, name, balances }, tabbable, onKeyDown }: PersonRowProps) {
  const chosen = useChosenPerson((state) => state.chosen === id)

  return (
    <li className="border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0">
      <ListRow
        id={`person-${id}`}
        chosen={chosen}
        tabbable={tabbable}
        onChoose={() => choosePerson(id)}
        onKeyDown={onKeyDown}
        className="min-h-13 gap-3 px-4 py-1.5"
      >
        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
        <span className="text-right text-sm tabular-nums">
          {balances.map((balance) => (
            <span key={balance.currency} className={cn('block', balance.debt < 0 && 'text-danger')}>
              {balanceWords(balance)}
            </span>
          ))}
        </span>
      </ListRow>
    </li>
  )
}
