import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useChosenWallet } from './stores/chosen-wallet'
import { focusWallet } from './utils/focus-wallet'
import { requestCount } from './utils/request-count'
import { archiveWithUndo, bringBack, deleteWithUndo, move } from './utils/wallet-actions'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useWalletCommands() {
  // The chosen wallet is not visible on other pages.
  const onWalletsPage = useRouterState({
    select: (state) => state.location.pathname === '/wallets',
  })
  const chosenWallet = useChosenWallet((state) => state.chosen)
  const chosen = onWalletsPage ? chosenWallet : undefined
  const wallets = useLiveQuery(walletsQuery)
  const archived = wallets?.find(({ id }) => id === chosen)?.archived
  const commands = useMemo<Command[]>(() => {
    const moveChosen = (direction: 'up' | 'down') => {
      if (!chosen || archived !== 0) {
        return
      }
      // The palette closing takes the focus away from the list.
      void move(chosen, direction).then(() => focusWallet(chosen))
    }
    return [
      {
        id: 'new-wallet',
        title: 'New wallet',
        shortcut: 'prefix n',
        shortcutPage: '/wallets',
        run: () => {
          if (!onWalletsPage) {
            return
          }
          useChosenWallet.setState({ chosen: 'new' })
          // A new form focuses its name as it opens; one already open is gone back to.
          moveToPane(2)
        },
      },
      {
        id: 'move-wallet-up',
        title: 'Move wallet up',
        shortcut: 'alt+arrowup',
        run: () => moveChosen('up'),
      },
      {
        id: 'move-wallet-down',
        title: 'Move wallet down',
        shortcut: 'alt+arrowdown',
        run: () => moveChosen('down'),
      },
      {
        id: 'count-wallet',
        title: 'Count wallet',
        shortcut: 'prefix m',
        shortcutPage: '/wallets',
        usable: chosen !== undefined && archived === 0,
        run: requestCount,
      },
      // Only for a wallet that is in the list, so the palette never offers what cannot happen.
      ...(chosen && archived === 0
        ? [
            {
              id: 'archive-wallet',
              title: 'Archive wallet',
              run: () => void archiveWithUndo(chosen),
            },
            { id: 'delete-wallet', title: 'Delete wallet', run: () => void deleteWithUndo(chosen) },
          ]
        : []),
      ...(chosen && archived === 1
        ? [
            {
              id: 'bring-wallet-back',
              title: 'Bring wallet back',
              run: () => void bringBack(chosen),
            },
          ]
        : []),
    ]
  }, [onWalletsPage, chosen, archived])
  useCommands(commands)
}
