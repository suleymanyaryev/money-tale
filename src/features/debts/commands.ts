import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { debtBalancesQuery } from '@/db/debts'
import { peopleQuery } from '@/db/people'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { onlyListed, useCommands, type Command } from '@/shared/commands/commands'
import { personDebtsKey } from './logic/person-debts-key'
import { useChosenPerson } from './stores/chosen-person'
import { openForgive } from './utils/open-forgive'
import { openSettle } from './utils/open-settle'

/** The panes the chosen person is acted on from. */
const entryPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useDebtsCommands() {
  const navigate = useNavigate()
  // The chosen person is not visible on other pages.
  const onDebtsPage = useRouterState({ select: (state) => state.location.pathname === '/debts' })
  const chosen = useChosenPerson((state) => state.chosen)
  const balances = useLiveQuery(debtBalancesQuery)
  const wallets = useLiveQuery(walletsQuery)
  const people = useLiveQuery(peopleQuery)
  const hasPerson = onDebtsPage && people?.some(({ id }) => id === chosen) === true
  const commands = useMemo<Command[]>(() => {
    const first = onDebtsPage ? balances?.find(({ personId }) => personId === chosen) : undefined
    return [
      {
        id: 'settle-debt',
        title: 'Settle debt',
        shortcut: 'prefix p',
        group: 'Debts',
        shortcutPage: '/debts',
        panes: entryPanes,
        usable: first !== undefined && wallets !== undefined,
        run: () => first && wallets && openSettle(first.personId, first, wallets),
      },
      {
        id: 'forgive-debt',
        title: 'Forgive the rest',
        shortcut: 'prefix f',
        group: 'Debts',
        shortcutPage: '/debts',
        panes: entryPanes,
        usable: first !== undefined && wallets !== undefined,
        run: () => first && wallets && openForgive(first.personId, first.currency, wallets),
      },
      {
        id: 'open-in-people',
        title: 'Open the person in People',
        shortcut: 'prefix j',
        group: 'Debts',
        shortcutPage: '/debts',
        panes: entryPanes,
        usable: hasPerson,
        run: () => void navigate({ to: '/lists/people', search: { person: chosen } }),
      },
      onlyListed(personDebtsKey),
    ]
  }, [navigate, onDebtsPage, chosen, hasPerson, balances, wallets])
  useCommands(commands)
}
