import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { debtBalancesQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenPerson } from './stores/chosen-person'
import { openForgiveForm } from './utils/balance-form'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useDebtsCommands() {
  // The chosen person is not visible on other pages.
  const onDebtsPage = useRouterState({
    select: (state) => state.location.pathname === '/debts',
  })
  const chosenId = useChosenPerson((state) => state.chosen)
  const balances = useLiveQuery(debtBalancesQuery)
  const wallets = useLiveQuery(walletsQuery)
  // With several balances the keys act on the first one shown.
  const first = onDebtsPage ? balances?.find(({ personId }) => personId === chosenId) : undefined
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'forgive-debt',
        title: 'Forgive the rest',
        shortcut: 'prefix f',
        shortcutPage: '/debts',
        usable: first !== undefined && wallets !== undefined,
        run: () => {
          if (first && wallets) {
            openForgiveForm(first.personId, first.currency, wallets)
          }
        },
      },
    ],
    [first, wallets],
  )
  useCommands(commands)
}
