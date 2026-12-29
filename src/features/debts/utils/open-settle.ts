import { editableAmount } from '@/shared/money/money'
import { showMessage } from '@/shared/undo/undo-store'
import { activeWalletsOf, type DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import { useOpenForm } from '../stores/open-form'

export function openSettle(personId: string, { currency, debt }: Balance, wallets: DebtWallet[]) {
  if (activeWalletsOf(currency, wallets).length === 0) {
    const original = `orig:${editableAmount(Math.abs(debt), currency)}${currency.toLowerCase()}`
    showMessage(
      `No active wallet in ${currency}. Type the repayment in the quick line with ${original}.`,
    )
    return
  }
  useOpenForm.setState(({ requests }) => ({
    open: { form: 'settle', personId, currency },
    requests: requests + 1,
  }))
}
