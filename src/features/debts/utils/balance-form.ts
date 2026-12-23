import type { CurrencyCode } from '@/shared/money/currencies'
import { showMessage } from '@/shared/undo/undo-store'
import { activeWallets, type DebtWallet } from '../logic/active-wallets'
import { useBalanceForm } from '../stores/balance-form'

export function openForgiveForm(personId: string, currency: CurrencyCode, wallets: DebtWallet[]) {
  if (activeWallets(wallets, currency).length === 0) {
    showMessage(`Forgiving this debt needs an active wallet in ${currency}.`)
    return
  }
  useBalanceForm.setState(({ focusRequest }) => ({
    open: { form: 'forgive', personId, currency },
    focusRequest: focusRequest + 1,
  }))
}

export const closeBalanceForm = () => useBalanceForm.setState({ open: undefined })
