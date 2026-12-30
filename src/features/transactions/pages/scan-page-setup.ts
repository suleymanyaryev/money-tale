// First, as its mocks are for what is imported after it.
import { changed, held, setUpPage, stored } from './search-page-setup'
import { vi } from 'vitest'
import { readScanLists } from '@/db/proposals'
import { closeReceipt } from '@/db/receipts'
import { scanReceipt } from '@/features/scanning'
import type { Reading } from '@/shared/receipt-reading/reading'
import { emptyEndpoint, type SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { useNextFocus } from '../stores/next-focus'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { useScanQueue } from '../stores/scan-queue'
import { forgetEntered } from '../utils/entered-actions'

type Result = Awaited<ReturnType<typeof scanReceipt>>

export const endpoint: SavedEndpoint = {
  ...emptyEndpoint,
  baseUrl: 'https://ai.example/v1',
  key: 'a-key',
  model: 'reader-1',
  connectionTest: { ok: true },
  imageTest: { ok: true },
}

export const photo = new File(['photo'], 'receipt.jpg', { type: 'image/jpeg' })

export const reading: Reading = {
  shop: 'Ak gaya',
  date: '2026-12-15',
  total: '12.00',
  lines: [
    {
      printed_text: 'SUT 1L',
      quantity: null,
      unit: null,
      size: null,
      unit_price: null,
      amount: '12.00',
      discount: null,
      price_before_discount: null,
      unsure: [],
      suggestion: { item: 'Milk', product: null, category: 'Food' },
    },
  ],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
}

export const acceptedId = '00000000-0000-4000-8000-000000000001'
/** As the query of the open receipt gives it. */
export const acceptedReceipt = {
  id: acceptedId,
  date: '2026-12-15',
  walletId: 'cash',
  shopId: 'ak-gaya',
  eventId: null,
  personIds: '[]',
  tagIds: '[]',
  note: '',
  printedTotal: 1200,
}

/** The scans that were asked for, each with its answer to give. */
export const scans: {
  given: Parameters<typeof scanReceipt>[0]
  answer: (result: Result) => Promise<void>
}[] = []

export const answerReady = () => scans.at(-1)!.answer({ ok: true, reading })
export const answerFailed = () => scans.at(-1)!.answer({ ok: false, reason: 'No answer came.' })

export const setEndpoint = (saved: SavedEndpoint) => {
  stored.settings = { ...stored.settings, 'scanning-endpoint': JSON.stringify(saved) }
  changed.tell()
}

/** The page with nothing entered and nothing scanned. */
export function setUpEntering() {
  setUpPage()
  forgetEntered()
  useScanQueue.setState({ queue: [] })
  useNextFocus.setState({ part: undefined })
  useReceiptSwitch.setState({ to: undefined, header: [], rowWaits: undefined, daysWait: 0 })
  useGrid.setState({
    selected: undefined,
    editing: undefined,
    rejected: {},
    keeping: undefined,
    folded: [],
  })
}

/** The same with a ready endpoint, whose scans the test answers. */
export function setUpScanning() {
  setUpEntering()
  setEndpoint(endpoint)
  stored.item = [{ id: 'milk', name: 'Milk' }]
  stored.shop = [{ id: 'ak-gaya', name: 'Ak gaya' }]
  useList.setState({ placeBeforeScan: undefined, photoOpen: false })
  scans.length = 0
  vi.mocked(scanReceipt).mockReset()
  vi.mocked(scanReceipt).mockImplementation((given) => {
    const { promise, answer } = held<Result>()
    scans.push({ given, answer })
    return promise
  })
  vi.mocked(readScanLists).mockImplementation(() =>
    Promise.resolve({
      items: stored.item.map((item) => ({ ...item, parentId: null })),
      shops: stored.shop,
      products: [],
      units: [],
      categories: ['Food', 'Transfer'].map((name) => ({
        id: name.toLowerCase(),
        name,
        kind: 'expense' as const,
        parentId: null,
        icon: 'car',
        color: 'blue',
        archived: 0,
      })),
    }),
  )
  vi.mocked(closeReceipt).mockReset()
  vi.mocked(closeReceipt).mockImplementation(() => {
    stored.openReceipt = []
    changed.tell()
    return Promise.resolve(undefined)
  })
}
