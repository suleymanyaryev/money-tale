import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { openReceiptQuery } from '@/db/receipts'
import { transactionsByIdsQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { correctionCategory } from '@/shared/category/built-in-categories'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useToday } from '@/shared/date/use-today'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useAddPaneSettings } from './hooks/use-add-pane-settings'
import { useLastRow } from './hooks/use-last-row'
import { useTransactions } from './hooks/use-transactions'
import { enteringWalletId } from './logic/entering-wallet'
import { isRepeatable } from './logic/grid-rows'
import { toFinishFilter } from './logic/filters'
import { shiftMonth } from './logic/months'
import { useGrid } from './stores/grid'
import { useList } from './stores/list'
import { useReceiptSwitch } from './stores/receipt-switch'
import { useSearchLine } from './stores/search-line'
import { useSelection } from './stores/selection'
import { stepDate } from './utils/add-pane-settings'
import { applyFilters } from './utils/apply-filters'
import { addEmptyRow, clearBatch } from './utils/batch-actions'
import { deleteSelection } from './utils/delete-selection'
import { deleteCurrent, deleteSelectedRow } from './utils/delete-transaction'
import { enterDetails } from './utils/details-selection'
import { stepReceiptDate } from './utils/edit-slip'
import { exportMatches } from './utils/export-matches'
import { addIn, takeOut } from './utils/move-line'
import { openAdd } from './utils/open-add'
import { openAdvancedSearch, openSearch, openToFinish } from './utils/open-search'
import { closeReceipt, continueReceipt, startReceipt } from './utils/receipt-actions'
import { repeatRow } from './utils/repeat-row'
import { askForAll, askForChange } from './utils/select-rows'
import { isDebt } from './logic/is-debt'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useTransactionsCommands() {
  const navigate = useNavigate()
  const onPage = useRouterState({ select: (state) => state.location.pathname === '/' })
  const hasFilters = useRouterState({
    select: (state) => Object.keys(state.location.search).length > 0,
  })
  const hasDraft = useSearchLine((state) => state.draft !== '')
  const toList = useSearchLine((state) => state.toList)
  const searching = onPage && (hasFilters || hasDraft)
  const isSearchOn = useSearchLine((state) => state.applied.length > 0)
  const today = useToday()
  const remembered = useAddPaneSettings()
  const date = remembered?.date ?? today
  const wallets = useLiveQuery(walletsQuery)?.filter(({ archived }) => !archived)
  const walletId = enteringWalletId(wallets ?? [], remembered?.walletId)
  const receipt = useTransactions(openReceiptQuery)?.[0]
  const onReceipt = receipt !== undefined
  const switching = useReceiptSwitch((state) => state.to !== undefined)
  const lastRow = useLastRow(receipt, date, walletId ?? '')
  const dateMonth = (receipt?.date ?? date).slice(0, 7)
  const chosenId = useList((state) => state.chosen)
  const chosenHasLeft = useList((state) => state.chosenHasLeft)
  const focusedRow = useList((state) => state.focusedRow)
  const searchFormOpen = useList((state) => state.searchFormOpen)
  const gridRowId = useGrid((state) => state.selected?.rowId)
  const selecting = useSelection((state) => state.ids.length > 0)
  const activePane = usePaneStore((state) => state.activeNumber)
  // The form, the selection, the details and the add pane are all pane 2. The form covers the others, and the
  // details show while a transaction is chosen.
  const inForm = activePane === 2 && searchFormOpen
  const inGrid = onPage && activePane === 2 && !searchFormOpen && !selecting && !chosenId
  // In the list it is the row with the keyboard, which is another one once the chosen one has left.
  const idInList = focusedRow ?? (chosenHasLeft ? undefined : chosenId)
  const currentId = onPage && activePane === 1 ? idInList : chosenId
  // The page shows what is current, but not while the list waits for the matches of a search, which
  // may leave it out.
  const canDeleteCurrent =
    onPage && currentId !== undefined && activePane !== 3 && !inForm && !selecting && !toList
  const targetId = currentId ?? (inGrid ? gridRowId : undefined)
  const target = useLiveQuery(transactionsByIdsQuery(targetId ? [targetId] : []))?.find(
    ({ id }) => id === targetId,
  )
  const receiptRow = useList((state) => state.receiptRow)
  // An id and not the row, which is new on every render and would offer the commands without end.
  const continuable = (activePane === 1 ? receiptRow : undefined) ?? target?.receiptId
  const inReceiptId = target?.receiptId ? target.id : undefined
  const isAddable =
    target &&
    !target.receiptId &&
    !target.transferId &&
    !isDebt(target) &&
    target.categoryId !== correctionCategory.id
  const addableId = onReceipt && isAddable ? target.id : undefined
  const commands = useMemo<Command[]>(() => {
    // Offered only for what can happen, so the palette never offers what cannot.
    // A navigation to the open page would drop the filters from its URL.
    const goToList = () => {
      if (!onPage) {
        void navigate({ to: '/' })
      }
    }
    const stepMonth = (by: number) => {
      goToList()
      useList.setState(({ month = dateMonth }) => ({ month: shiftMonth(month, by) }))
    }
    // The receipt and the last row known here are of before the switch, until the page shows it.
    const addRow = (row: 'empty' | 'repeated', add: () => Promise<void>) => {
      if (useReceiptSwitch.getState().to) {
        useReceiptSwitch.setState({ rowWaits: row })
      } else {
        void add()
      }
    }
    const step = (days: number) => {
      if (useReceiptSwitch.getState().to) {
        useReceiptSwitch.setState(({ daysWait }) => ({ daysWait: daysWait + days }))
      } else {
        void (onReceipt ? stepReceiptDate(days) : stepDate(days, today))
      }
    }
    return [
      {
        id: 'search',
        title: 'Search transactions',
        shortcut: 'prefix /',
        run: () => {
          goToList()
          openSearch()
        },
      },
      {
        id: 'advanced-search',
        title: 'Advanced search',
        shortcut: 'prefix \\',
        run: () => {
          goToList()
          openAdvancedSearch()
        },
      },
      {
        id: 'to-finish',
        title: 'Transactions to finish',
        shortcut: 'prefix q',
        run: () => {
          openToFinish()
          void applyFilters(navigate, [toFinishFilter], { draft: '', replace: onPage })
        },
      },
      {
        id: 'export-matches',
        title: 'Export the matches as CSV',
        usable: isSearchOn,
        run: () => void exportMatches(),
      },
      {
        id: 'add-transactions',
        title: 'Add transactions',
        shortcut: 'prefix n',
        shortcutPage: '/',
        run: () => {
          goToList()
          openAdd()
        },
      },
      {
        id: 'empty-row',
        title: 'Add pane: empty row',
        shortcut: 'alt+r',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => {
          goToList()
          addRow('empty', () => addEmptyRow(onReceipt))
        },
      },
      {
        id: 'repeat-row',
        title: 'Add pane: repeat the last row',
        shortcut: 'alt+a',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: (lastRow && isRepeatable(lastRow)) || switching,
        run: () => {
          goToList()
          addRow('repeated', () => repeatRow(lastRow!, onReceipt))
        },
      },
      {
        id: 'receipt',
        title: onReceipt ? 'Receipt: close' : 'Receipt: start',
        shortcut: 'prefix r',
        shortcutPage: '/',
        usable: onReceipt || walletId !== undefined,
        run: () => {
          goToList()
          void (onReceipt ? closeReceipt() : startReceipt({ date, walletId: walletId! }))
        },
      },
      ...(continuable
        ? [
            {
              id: 'continue-receipt',
              title: 'Receipt: continue',
              run: () => {
                goToList()
                void continueReceipt(continuable)
              },
            },
          ]
        : []),
      ...(inReceiptId
        ? [
            {
              id: 'take-out',
              title: 'Transaction: take out of the receipt',
              run: () => {
                goToList()
                // With no current transaction, the line is the one selected in the grid.
                void takeOut(inReceiptId, currentId === undefined)
              },
            },
          ]
        : []),
      ...(addableId
        ? [
            {
              id: 'add-in',
              title: 'Transaction: add to the open receipt',
              run: () => {
                goToList()
                void addIn(addableId)
              },
            },
          ]
        : []),
      {
        id: 'clear-batch',
        title: 'Add pane: clear the batch',
        shortcut: 'alt+c',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: clearBatch,
      },
      {
        id: 'date-back',
        title: 'Add pane: date a day back',
        shortcut: 'alt+[',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => step(-1),
      },
      {
        id: 'date-forward',
        title: 'Add pane: date a day forward',
        shortcut: 'alt+]',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => step(1),
      },
      {
        id: 'previous-month',
        title: 'List: previous month',
        usable: !searching,
        run: () => stepMonth(-1),
      },
      { id: 'next-month', title: 'List: next month', usable: !searching, run: () => stepMonth(1) },
      {
        id: 'select-all',
        title: 'List: select all',
        shortcut: 'prefix a',
        shortcutPage: '/',
        run: () => {
          goToList()
          askForAll()
        },
      },
      ...(currentId && !selecting
        ? [
            {
              id: 'open-details',
              title: 'Transaction: open the details',
              run: () => {
                goToList()
                enterDetails(currentId)
              },
            },
          ]
        : []),
      // By the active pane, so the strip offers it only where it deletes something.
      {
        id: 'delete-transaction',
        title: 'Transaction: delete',
        shortcut: 'prefix d',
        shortcutPage: '/',
        usable: canDeleteCurrent,
        run: () => deleteCurrent(currentId!),
      },
      {
        id: 'change-selection',
        title: 'Selected transactions: change',
        shortcut: 'prefix e',
        shortcutPage: '/',
        usable: selecting,
        run: askForChange,
      },
      {
        id: 'delete-selection',
        title: 'Selected transactions: delete',
        shortcut: 'prefix d',
        shortcutPage: '/',
        usable: selecting && !inForm,
        run: () => void deleteSelection(),
      },
      {
        id: 'delete-batch-row',
        title: 'Batch: delete the row',
        shortcut: 'prefix d',
        shortcutPage: '/',
        usable: inGrid && gridRowId !== undefined,
        run: deleteSelectedRow,
      },
    ]
  }, [
    addableId,
    canDeleteCurrent,
    continuable,
    currentId,
    date,
    dateMonth,
    gridRowId,
    inForm,
    inGrid,
    inReceiptId,
    isSearchOn,
    lastRow,
    navigate,
    onPage,
    onReceipt,
    searching,
    selecting,
    switching,
    today,
    walletId,
  ])
  useCommands(commands)
}
