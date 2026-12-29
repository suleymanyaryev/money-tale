import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { ratesQuery } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { onlyListed, useCommands, type Command } from '@/shared/commands/commands'
import { switchDetails } from '@/shared/ui/switch-details'
import { changeRateKey } from './logic/change-rate-key'

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useCurrenciesCommands() {
  const inSettings = useRouterState({ select: (state) => state.location.pathname === '/settings' })
  const hasRates = (useLiveQuery(ratesQuery)?.length ?? 0) > 0
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'all-rates',
        title: 'Show or hide all rates',
        shortcut: 'prefix h',
        group: 'Settings',
        shortcutPage: '/settings',
        usable: inSettings && hasRates,
        run: () => switchDetails('#rates details'),
      },
      onlyListed(changeRateKey),
    ],
    [inSettings, hasRates],
  )
  useCommands(commands)
}
