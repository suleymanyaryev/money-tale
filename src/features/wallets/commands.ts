import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { switchDetails } from '@/shared/ui/switch-details'
import { useWalletUses } from './hooks/use-wallet-uses'
import { walletMoves } from './logic/wallet-moves'
import { whyNotDelete } from './logic/wallet-uses'
import { useChosenWallet } from './stores/chosen-wallet'
import { chooseWallet } from './utils/choose-wallet'
import { focusWallet } from './utils/focus-wallet'
import { requestCount } from './utils/request-count'
import { archiveWithUndo, bringBack, deleteWithUndo, move } from './utils/wallet-actions'

const chosenWalletPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useWalletsCommands() {
  const navigate = useNavigate()
  // The chosen wallet is not visible on other pages.
  const onWalletsPage = useRouterState({
    select: (state) => state.location.pathname === '/wallets',
  })
  const chosenWallet = useChosenWallet((state) => state.chosen)
  const chosen = onWalletsPage ? chosenWallet : undefined
  const wallets = useLiveQuery(walletsQuery)
  const wallet = wallets?.find(({ id }) => id === chosen)
  const archived = wallet?.archived
  const uses = useWalletUses(wallet?.id)
  const deletable = archived === 0 && uses !== undefined && !whyNotDelete(uses)
  const hasArchived = onWalletsPage && wallets?.some((wallet) => wallet.archived) === true
  const { canMoveUp, canMoveDown } = walletMoves(wallets ?? [], chosen)
  const commands = useMemo<Command[]>(() => {
    // The palette closing takes the focus away from the list.
    const moveChosen = (direction: 'up' | 'down') =>
      void move(chosen!, direction).then(() => focusWallet(chosen!))
    return [
      {
        id: 'new-wallet',
        title: 'New wallet',
        shortcut: 'prefix n',
        group: 'Wallets',
        shortcutPage: '/wallets',
        run: () => {
          chooseWallet('new')
          if (onWalletsPage) {
            // A new form focuses its name as it opens; one already open is gone back to.
            moveToPane(2)
          } else {
            // The page starts in the empty form.
            void navigate({ to: '/wallets' })
          }
        },
      },
      {
        id: 'move-wallet-up',
        title: 'Move wallet up',
        shortcut: 'alt+arrowup',
        group: 'Wallets',
        usable: canMoveUp,
        run: () => moveChosen('up'),
      },
      {
        id: 'move-wallet-down',
        title: 'Move wallet down',
        shortcut: 'alt+arrowdown',
        group: 'Wallets',
        usable: canMoveDown,
        run: () => moveChosen('down'),
      },
      {
        id: 'count-wallet',
        title: 'Count wallet',
        shortcut: 'prefix m',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: chosenWalletPanes,
        usable: chosen !== undefined && archived === 0,
        run: requestCount,
      },
      {
        id: 'archive-wallet',
        title: 'Archive wallet',
        shortcut: 'prefix a',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: chosenWalletPanes,
        usable: chosen !== undefined && archived === 0,
        run: () => void archiveWithUndo(chosen!),
      },
      {
        id: 'bring-wallet-back',
        title: 'Bring wallet back',
        shortcut: 'prefix a',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: chosenWalletPanes,
        usable: chosen !== undefined && archived === 1,
        run: () => void bringBack(chosen!),
      },
      {
        id: 'delete-wallet',
        title: 'Delete wallet',
        shortcut: 'prefix x',
        group: 'Wallets',
        shortcutPage: '/wallets',
        panes: chosenWalletPanes,
        usable: deletable,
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
  }, [navigate, onWalletsPage, chosen, archived, deletable, canMoveUp, canMoveDown, hasArchived])
  useCommands(commands)
}
