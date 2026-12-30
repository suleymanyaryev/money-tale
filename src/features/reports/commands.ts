import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import type { ReportSearch } from './logic/report-search'
import { stepPeriod } from './utils/step-period'

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useReportsCommands() {
  const navigate = useNavigate()
  // The shown month or year is in the address of the page. Other pages and all time have none.
  const hasSteps = useRouterState({
    select: ({ location }) =>
      location.pathname === '/reports' && (location.search as ReportSearch).span !== 'all',
  })
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'previous-report-period',
        title: 'Reports: previous month or year',
        shortcut: 'prefix [',
        group: 'Reports',
        shortcutPage: '/reports',
        usable: hasSteps,
        run: () => stepPeriod(navigate, -1),
      },
      {
        id: 'next-report-period',
        title: 'Reports: next month or year',
        shortcut: 'prefix ]',
        group: 'Reports',
        shortcutPage: '/reports',
        usable: hasSteps,
        run: () => stepPeriod(navigate, 1),
      },
    ],
    [navigate, hasSteps],
  )
  useCommands(commands)
}
