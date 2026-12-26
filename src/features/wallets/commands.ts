import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { switchDetails } from '@/shared/ui/switch-details'
import { useChosenWallet } from './stores/chosen-wallet'
import { focusWallet } from './utils/focus-wallet'
import { requestCount } from './utils/request-count'
import { archiveWithUndo, bringBack, deleteWithUndo, move } from './utils/wallet-actions'

/** The panes the chosen wallet is acted on from. */
const entryPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useWalletCommands() {
  // The chosen wallet is not visible on other pages.
  const onWalletsPage = useRouterState({
    select: (state) => state.location.pathname === '/wallets',
  })
  const chosenWallet = useChosenWallet((state) => state.chosen)
  const chosen = onWalletsPage ? chosenWallet : undefined
  const wallets = useLiveQuery(walletsQuery)
  const archived = wallets?.find(({ id }) => id === chosen)?.archived
  const hasArchived = onWalletsPage && wallets?.some((wallet) => wallet.archived) === true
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
        group: 'Wallets',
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
        group: 'Wallets',
        run: () => moveChosen('up'),
      },
      {
        id: 'move-wallet-down',
        title: 'Move wallet down',
        shortcut: 'alt+arrowdown',
        group: 'Wallets',
        run: () => moveChosen('down'),
      },
      {
        id: 'count-wallet',
        title: 'Count wallet',
        shortcut: 'prefix m',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: entryPanes,
        usable: chosen !== undefined && archived === 0,
        run: requestCount,
      },
      {
        id: 'archive-wallet',
        title: 'Archive wallet',
        shortcut: 'prefix a',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: entryPanes,
        usable: chosen !== undefined && archived === 0,
        run: () => void archiveWithUndo(chosen!),
      },
      {
        id: 'bring-wallet-back',
        title: 'Bring wallet back',
        shortcut: 'prefix a',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: entryPanes,
        usable: chosen !== undefined && archived === 1,
        run: () => void bringBack(chosen!),
      },
      {
        id: 'delete-wallet',
        title: 'Delete wallet',
        shortcut: 'prefix x',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: entryPanes,
        usable: chosen !== undefined && archived === 0,
        run: () => void deleteWithUndo(chosen!),
      },
      {
        id: 'archived-wallets',
        title: 'Show or hide the archived wallets',
        shortcut: 'prefix h',
        group: 'Wallets',
        shortcutPage: '/wallets',
        usable: hasArchived,
        run: () => switchDetails('#archived-wallets'),
      },
    ]
  }, [onWalletsPage, chosen, archived, hasArchived])
  useCommands(commands)
}
