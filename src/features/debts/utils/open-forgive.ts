import type { CurrencyCode } from '@/shared/money/currencies'
import { showMessage } from '@/shared/undo/undo-store'
import { activeWalletsOf, type DebtWallet } from '../logic/active-wallets'
import { openDebtForm } from './debt-form'

export function openForgive(personId: string, currency: CurrencyCode, wallets: DebtWallet[]) {
  if (activeWalletsOf(currency, wallets).length === 0) {
    showMessage(`No active wallet in ${currency}. Forgiving this debt needs one.`)
    return
  }
  openDebtForm({ form: 'forgive', personId, currency })
}
