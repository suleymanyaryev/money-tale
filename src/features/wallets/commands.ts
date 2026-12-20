import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { moveWallet } from '@/db/wallets'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenWallet } from './stores/chosen-wallet'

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
    ],
    [navigate],
  )
  useCommands(commands)
}
