import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { debtBalancesQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenPerson } from './stores/chosen-person'
import { openForgive } from './utils/open-forgive'
import { openSettle } from './utils/open-settle'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useDebtsCommands() {
  // The chosen person is not visible on other pages.
  const onDebtsPage = useRouterState({ select: (state) => state.location.pathname === '/debts' })
  const chosen = useChosenPerson((state) => state.chosen)
  const balances = useLiveQuery(debtBalancesQuery)
  const wallets = useLiveQuery(walletsQuery)
  const commands = useMemo<Command[]>(() => {
    const first = onDebtsPage ? balances?.find(({ personId }) => personId === chosen) : undefined
    return [
      {
        id: 'settle-debt',
        title: 'Settle debt',
        shortcut: 'prefix p',
        shortcutPage: '/debts',
        usable: first !== undefined && wallets !== undefined,
        run: () => first && wallets && openSettle(first.personId, first, wallets),
      },
      {
        id: 'forgive-debt',
        title: 'Forgive the rest',
        shortcut: 'prefix f',
        shortcutPage: '/debts',
        usable: first !== undefined && wallets !== undefined,
        run: () => first && wallets && openForgive(first.personId, first.currency, wallets),
      },
    ]
  }, [onDebtsPage, chosen, balances, wallets])
  useCommands(commands)
}
