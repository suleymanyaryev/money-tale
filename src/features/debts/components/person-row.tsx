import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { balanceWords } from '../logic/balance-words'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'

interface PersonRowProps {
  person: PersonWithDebts
  tabbable: boolean
  onKeyDown: (event: KeyboardEvent) => void
}

export function PersonRow({ person: { id, name, balances }, tabbable, onKeyDown }: PersonRowProps) {
  const chosen = useChosenPerson((state) => state.chosen === id)

  return (
    <li className="border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0">
      <button
        id={`person-${id}`}
        type="button"
        aria-pressed={chosen}
        tabIndex={tabbable ? 0 : -1}
        onClick={(event) => {
          // Safari does not focus a button when it is clicked, and the arrows need the focus.
          event.currentTarget.focus()
          useChosenPerson.setState({ chosen: id })
        }}
        onKeyDown={onKeyDown}
        className="flex min-h-13 w-full items-center gap-3 rounded-[inherit] px-4 py-1.5 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]"
      >
        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
        <span className="text-right text-sm tabular-nums">
          {balances.map((balance) => (
            <span key={balance.currency} className={cn('block', balance.debt < 0 && 'text-danger')}>
              {balanceWords(balance)}
            </span>
          ))}
        </span>
      </button>
    </li>
  )
}
