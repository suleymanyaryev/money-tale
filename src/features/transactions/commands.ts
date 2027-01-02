import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { openReceiptQuery } from '@/db/receipts'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { onlyListed, useCommands, type Command } from '@/shared/commands/commands'
import { useToday } from '@/shared/date/use-today'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useDesktop } from '@/shared/ui/use-desktop'
import { useAddPaneSettings } from './hooks/use-add-pane-settings'
import { useCommandTargets } from './hooks/use-command-targets'
import { useLastRow } from './hooks/use-last-row'
import { useListCovered } from './hooks/use-list-covered'
import { useReadyEndpoint } from './hooks/use-ready-endpoint'
import { useTransactions } from './hooks/use-transactions'
import { rightPane } from './logic/right-pane'
import { enteringWalletId } from './logic/entering-wallet'
import { clearSearchKey, deselectRefusedKey, emptyFieldKey, examplesKey } from './logic/form-keys'
import { isRepeatable } from './logic/grid-rows'
import {
  acceptKey,
  discardKey,
  scanAgainKey,
  stopScanKey,
  zoomInKey,
  zoomOutKey,
} from './logic/scan-keys'
import { addFilters, startingFilters, toFinishFilter } from './logic/filters'
import { walletSelectId } from './utils/wallet-select'
import { useGrid } from './stores/grid'
import { useList } from './stores/list'
import { useReceiptSwitch } from './stores/receipt-switch'
import { holdsAddPane, openProposal, readsReceipts, useScanQueue } from './stores/scan-queue'
import { useSearchLine } from './stores/search-line'
import { useSelection } from './stores/selection'
import { stepDate } from './utils/add-pane-settings'
import { applyFilters } from './utils/apply-filters'
import { goToNextToCheck } from './utils/check-rows'
import { openScanDialog } from './utils/choose-photos'
import { addEmptyRow, clearEntered } from './utils/entered-actions'
import { deleteSelection } from './utils/delete-selection'
import { deleteCurrent, deleteSelectedRow } from './utils/delete-transaction'
import { enterDetails } from './utils/details-selection'
import { stepProposalDate } from './utils/edit-proposal-header'
import { stepReceiptDate } from './utils/edit-slip'
import { exportMatches } from './utils/export-matches'
import { addIn, takeOut } from './utils/move-line'
import { openAdd } from './utils/open-add'
import { openPrices } from './utils/open-prices'
import { openAdvancedSearch, openSearch, openToFinish } from './utils/open-search'
import { closeReceipt, continueReceipt, startReceipt } from './utils/receipt-actions'
import { repeatRow } from './utils/repeat-row'
import { askForAll, askForChange, dropSelection, leaveSelection } from './utils/select-rows'
import { browseMonth } from './utils/list-view'

const currentTransactionPanes = ['list', 'details', 'add']
const selectionPanes = ['list', 'selection']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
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
  const shownWalletId = wallets?.find(({ id }) => id === remembered?.listWalletId)?.id
  const proposalDate = useScanQueue((state) => openProposal(state)?.header.date)
  const inProposal = proposalDate !== undefined
  const hasRowsToCheck = useScanQueue((state) =>
    Boolean(openProposal(state)?.rows.some(({ reasons }) => reasons.length > 0)),
  )
  const openReceipt = useTransactions(openReceiptQuery)?.[0]
  const isScanning = useScanQueue(holdsAddPane)
  const isReading = useScanQueue(readsReceipts)
  const withEndpoint = useReadyEndpoint()
  // Another tab may open one while a scan has the add pane here.
  const receipt = isScanning ? undefined : openReceipt
  const onReceipt = receipt !== undefined
  const switching = useReceiptSwitch((state) => state.to !== undefined)
  const lastRow = useLastRow(receipt, date, walletId ?? '')
  const dateMonth = (proposalDate ?? receipt?.date ?? date).slice(0, 7)
  const chosenId = useList((state) => state.chosen)
  const chosenHasLeft = useList((state) => state.chosenHasLeft)
  const focusedRow = useList((state) => state.focusedRow)
  const searchFormOpen = useList((state) => state.searchFormOpen)
  const gridRowId = useGrid((state) => state.selected?.rowId)
  const listCovered = useListCovered()
  const selecting = useSelection((state) => state.ids.length > 0)
  const hasSelection = selecting && !listCovered
  const canBrowse = !searching && !listCovered
  const activePane = usePaneStore((state) => state.activeName)
  const activePaneNumber = usePaneStore((state) => state.activeNumber)
  const isDesktop = useDesktop()
  // The form, the selection, the details and the add pane are all pane 2. The form covers the others, and the
  // details show while a transaction is chosen.
  const inForm = activePaneNumber === 2 && searchFormOpen
  const shows = rightPane({
    searchFormOpen,
    isSelecting: selecting,
    hasChosen: chosenId !== undefined,
  })
  const inGrid = onPage && activePaneNumber === 2 && shows === 'add'
  // In the list it is the row with the keyboard, which is another one once the chosen one has left.
  const idInList = focusedRow ?? (chosenHasLeft ? undefined : chosenId)
  const currentId = onPage && activePane === 'list' ? idInList : chosenId
  // The page shows what is current, but not while the list waits for the matches of a search, which
  // may leave it out.
  const canDeleteCurrent =
    onPage && currentId !== undefined && activePaneNumber !== 3 && !inForm && !selecting && !toList
  // In pane 2 the form or the selection covers the details of the chosen one.
  const isCovered = activePaneNumber === 2 && ['advanced search', 'selection'].includes(shows)
  const shownId = currentId ?? (inGrid ? gridRowId : undefined)
  const targetId = isCovered ? undefined : shownId
  const { continuable, inReceiptId, addableId, itemId, productId } = useCommandTargets(
    targetId,
    onReceipt,
  )
  const hasPrices = onPage && currentId !== undefined && itemId !== undefined
  const commands = useMemo<Command[]>(() => {
    // A navigation to the open page would drop the filters from its URL.
    const goToList = () => {
      if (!onPage) {
        void navigate({ to: '/' })
      }
    }
    const stepMonth = (by: number) => {
      goToList()
      browseMonth(by, dateMonth)
    }
    // The receipt and the last row known here are of before the switch, until the page shows it.
    const addRow = (row: 'empty' | 'repeated', add: () => Promise<void>) => {
      if (!inProposal && useReceiptSwitch.getState().to) {
        useReceiptSwitch.setState({ rowWaits: row })
      } else {
        void add()
      }
    }
    const step = (days: number) => {
      goToList()
      if (inProposal) {
        stepProposalDate(days)
      } else if (useReceiptSwitch.getState().to) {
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
        group: 'Transactions',
        usable: !listCovered,
        run: () => {
          goToList()
          // The bar of the selection is in the place of the search line there.
          if (!isDesktop) {
            dropSelection()
          }
          openSearch()
        },
      },
      {
        id: 'advanced-search',
        title: 'Advanced search',
        shortcut: 'prefix \\',
        group: 'Transactions',
        usable: !listCovered,
        run: () => {
          goToList()
          openAdvancedSearch()
        },
      },
      {
        id: 'to-finish',
        title: 'Transactions to finish',
        shortcut: 'prefix q',
        group: 'Transactions',
        usable: !listCovered,
        run: () => {
          openToFinish()
          // A search of its own, also in place of one that is on.
          const filters = addFilters(startingFilters(shownWalletId), [toFinishFilter])
          void applyFilters(navigate, filters, { draft: '', replace: onPage })
        },
      },
      {
        id: 'export-matches',
        title: 'Export the matches as CSV',
        shortcut: 'prefix y',
        group: 'Transactions',
        shortcutPage: '/',
        panes: ['list'],
        usable: isSearchOn && !listCovered,
        run: () => void exportMatches(),
      },
      {
        id: 'add-transactions',
        title: 'Add transactions',
        shortcut: 'prefix n',
        group: 'Transactions',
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
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: !isReading,
        run: () => {
          goToList()
          addRow('empty', () => addEmptyRow(onReceipt || inProposal))
        },
      },
      {
        id: 'repeat-row',
        title: 'Add pane: repeat the last row',
        shortcut: 'alt+a',
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: !isReading && ((lastRow && isRepeatable(lastRow)) || (switching && !inProposal)),
        run: () => {
          goToList()
          addRow('repeated', () => repeatRow(lastRow!, onReceipt || inProposal))
        },
      },
      {
        id: 'next-to-check',
        title: 'Next row to check',
        // Not alt+n: on a Mac Option+N starts an accent, which would be typed into the cell.
        shortcut: 'alt+m',
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: hasRowsToCheck,
        run: () => {
          goToList()
          void goToNextToCheck()
        },
      },
      {
        id: 'receipt',
        title: onReceipt ? 'Receipt: close' : 'Receipt: start',
        shortcut: 'prefix r',
        group: 'Transactions',
        shortcutPage: '/',
        usable: !isScanning && (onReceipt || walletId !== undefined),
        run: () => {
          goToList()
          void (onReceipt ? closeReceipt() : startReceipt({ date, walletId: walletId! }))
        },
      },
      {
        id: 'scan-receipt',
        title: 'Scan a receipt',
        shortcut: 'prefix m',
        group: 'Transactions',
        shortcutPage: '/',
        // With no endpoint it can run, to say so. More receipts join the queue.
        usable: withEndpoint !== undefined && walletId !== undefined,
        run: () =>
          withEndpoint!(() => {
            goToList()
            openScanDialog({ date, walletId: walletId! })
          }),
      },
      {
        id: 'continue-receipt',
        title: 'Receipt: continue',
        shortcut: 'prefix k',
        group: 'Transactions',
        shortcutPage: '/',
        panes: currentTransactionPanes,
        usable: !isScanning && Boolean(continuable),
        run: () => {
          goToList()
          void continueReceipt(continuable!)
        },
      },
      {
        id: 'take-out',
        title: 'Transaction: take out of the receipt',
        shortcut: 'prefix o',
        group: 'Transactions',
        shortcutPage: '/',
        panes: currentTransactionPanes,
        usable: !isScanning && inReceiptId !== undefined,
        run: () => {
          goToList()
          // With no current transaction, the line is the one selected in the grid.
          void takeOut(inReceiptId!, currentId === undefined)
        },
      },
      {
        id: 'add-in',
        title: 'Transaction: add to the open receipt',
        shortcut: 'prefix p',
        group: 'Transactions',
        shortcutPage: '/',
        panes: currentTransactionPanes,
        usable: !isScanning && addableId !== undefined,
        run: () => {
          goToList()
          void addIn(addableId!)
        },
      },
      {
        id: 'list-wallet',
        title: 'List: choose the wallet',
        shortcut: 'prefix v',
        group: 'Transactions',
        shortcutPage: '/',
        usable: onPage && !listCovered,
        run: () => document.querySelector<HTMLElement>(`#${walletSelectId}`)?.focus(),
      },
      {
        id: 'clear-entered',
        title: 'Add pane: clear just entered',
        shortcut: 'alt+c',
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: !isScanning,
        run: () => {
          goToList()
          clearEntered()
        },
      },
      {
        id: 'date-back',
        title: 'Add pane: date a day back',
        shortcut: 'alt+[',
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: !isReading,
        run: () => step(-1),
      },
      {
        id: 'date-forward',
        title: 'Add pane: date a day forward',
        shortcut: 'alt+]',
        group: 'Add pane',
        shortcutPage: '/',
        worksWhileTyping: true,
        usable: !isReading,
        run: () => step(1),
      },
      {
        id: 'previous-month',
        title: 'List: previous month',
        shortcut: 'prefix [',
        group: 'Transactions',
        shortcutPage: '/',
        usable: canBrowse,
        run: () => stepMonth(-1),
      },
      {
        id: 'next-month',
        title: 'List: next month',
        shortcut: 'prefix ]',
        group: 'Transactions',
        shortcutPage: '/',
        usable: canBrowse,
        run: () => stepMonth(1),
      },
      {
        id: 'select-all',
        title: 'List: select all',
        shortcut: 'prefix a',
        group: 'Transactions',
        shortcutPage: '/',
        usable: !listCovered,
        run: () => {
          goToList()
          askForAll()
        },
      },
      {
        id: 'open-details',
        title: 'Transaction: open the details',
        usable: currentId !== undefined && !selecting,
        run: () => {
          goToList()
          enterDetails(currentId!)
        },
      },
      {
        id: 'transaction-prices',
        title: 'Price history',
        shortcut: 'prefix h',
        group: 'Transactions',
        shortcutPage: '/',
        panes: ['list', 'details'],
        usable: hasPrices,
        run: () => openPrices(navigate, { id: currentId!, itemId: itemId!, productId }),
      },
      // By the active pane too, for the palette, which `panes` does not narrow.
      {
        id: 'delete-transaction',
        title: 'Transaction: delete',
        shortcut: 'prefix x',
        group: 'Transactions',
        shortcutPage: '/',
        panes: currentTransactionPanes,
        usable: canDeleteCurrent,
        run: () => deleteCurrent(currentId!),
      },
      {
        id: 'change-selection',
        title: 'Selected transactions: change',
        shortcut: 'prefix e',
        group: 'Transactions',
        shortcutPage: '/',
        panes: selectionPanes,
        usable: hasSelection,
        run: askForChange,
      },
      {
        id: 'delete-selection',
        title: 'Selected transactions: delete',
        shortcut: 'prefix x',
        group: 'Transactions',
        shortcutPage: '/',
        panes: selectionPanes,
        usable: hasSelection && !inForm,
        run: () => void deleteSelection(),
      },
      {
        id: 'delete-entered-row',
        title: 'Just entered: delete the row',
        shortcut: 'prefix x',
        group: 'Transactions',
        shortcutPage: '/',
        panes: ['add'],
        usable: inGrid && gridRowId !== undefined,
        run: deleteSelectedRow,
      },
      {
        id: 'clear-selection',
        title: 'Selected transactions: clear the selection',
        shortcut: 'prefix z',
        group: 'Transactions',
        shortcutPage: '/',
        panes: selectionPanes,
        usable: onPage && hasSelection && !searchFormOpen,
        run: leaveSelection,
      },
      ...[
        acceptKey,
        discardKey,
        emptyFieldKey,
        deselectRefusedKey,
        clearSearchKey,
        examplesKey,
        stopScanKey,
        scanAgainKey,
        zoomInKey,
        zoomOutKey,
      ].map((key) => onlyListed(key)),
    ]
  }, [
    addableId,
    canBrowse,
    canDeleteCurrent,
    continuable,
    currentId,
    date,
    dateMonth,
    gridRowId,
    hasPrices,
    hasRowsToCheck,
    hasSelection,
    inForm,
    inGrid,
    inProposal,
    inReceiptId,
    isDesktop,
    isReading,
    isScanning,
    isSearchOn,
    itemId,
    lastRow,
    listCovered,
    navigate,
    onPage,
    onReceipt,
    productId,
    searchFormOpen,
    selecting,
    shownWalletId,
    switching,
    today,
    walletId,
    withEndpoint,
  ])
  useCommands(commands)
}
