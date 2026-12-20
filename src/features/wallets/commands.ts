import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useLiveQuery } from '@/db/use-live-query'
import { moveWallet, walletsQuery } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenWallet } from './stores/chosen-wallet'
import { archiveWithUndo, bringBack, deleteWithUndo } from './utils/wallet-actions'

function move(direction: 'up' | 'down') {
  const { chosen } = useChosenWallet.getState()
  if (!chosen || chosen === 'new') return
  void moveWallet(chosen, direction).then(() =>
    // The palette closing takes the focus away from the list.
    document.querySelector<HTMLElement>(`#wallet-${chosen}`)?.focus(),
  )
}

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useWalletCommands() {
  const navigate = useNavigate()
  const chosen = useChosenWallet((state) => state.chosen)
  const wallets = useLiveQuery(walletsQuery)
  const archived = wallets?.find(({ id }) => id === chosen)?.archived
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-wallet',
        title: 'New wallet',
        shortcut: 'n',
        run: () => {
          useChosenWallet.setState({ chosen: 'new' })
          void navigate({ to: '/wallets' })
        },
      },
      {
        id: 'move-wallet-up',
        title: 'Move wallet up',
        shortcut: 'alt+arrowup',
        run: () => move('up'),
      },
      {
        id: 'move-wallet-down',
        title: 'Move wallet down',
        shortcut: 'alt+arrowdown',
        run: () => move('down'),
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
    ],
    [navigate, chosen, archived],
  )
  useCommands(commands)
}
