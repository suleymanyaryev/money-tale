import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import {
  archiveWallet,
  deleteWallet,
  moveWallet,
  restoreWallet,
  unarchiveWallet,
} from '@/db/wallets'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenWallet } from '../stores/chosen-wallet'

export const move = (id: string, direction: 'up' | 'down') =>
  attempt('Could not move the wallet', () => moveWallet(id, direction))

export const archiveWithUndo = (id: string) =>
  attempt('Could not archive the wallet', async () => {
    await archiveWallet(id)
    showMessage('Wallet archived.', () => unarchiveWallet(id))
  })

export const bringBack = (id: string) =>
  attempt('Could not bring the wallet back', async () => {
    await unarchiveWallet(id)
    showMessage('Wallet brought back.')
  })

export const deleteWithUndo = (id: string) =>
  attempt('Could not delete the wallet', async () => {
    const row = await deleteWallet(id)
    if (useChosenWallet.getState().chosen === id) {
      useChosenWallet.setState({ chosen: undefined })
    }
    showMessage('Wallet deleted.', () =>
      undo(async () => {
        try {
          await restoreWallet(row)
        } catch (error) {
          if (error instanceof NameTakenError) {
            throw new IntegrityError(`Another wallet is called “${row.name}” now.`)
          }
          throw error
        }
      }),
    )
  })
