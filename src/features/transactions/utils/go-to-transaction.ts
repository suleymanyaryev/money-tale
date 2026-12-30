import type { useNavigate } from '@tanstack/react-router'
import { useList } from '../stores/list'
import { showInList } from './add-pane-settings'
import { applyFilters } from './apply-filters'
import { openTransaction } from './choose-transaction'
import { keepKeyboardFromSearch } from './open-search'

/** Opens the Transactions page on one transaction: its month, with it chosen and its details beside. */
export async function goToTransaction(
  navigate: ReturnType<typeof useNavigate>,
  { id, date, walletId }: { id: string; date: string; walletId: string },
) {
  await showInList(walletId)
  keepKeyboardFromSearch()
  useList.setState({ month: date.slice(0, 7) })
  openTransaction(id)
  await applyFilters(navigate, [], { draft: '', replace: false })
}
