import { readScanLists } from '@/db/proposals'
import { readEndpoint, scanningEndpointQuery } from '@/db/scanning-endpoint'
import { scanReceipt } from '@/features/scanning'
import { moveToPane, moveToPaneOnceShown, startPaneOnceShown } from '@/shared/panes/pane-moves'
import { isReadyToScan } from '@/shared/receipt-reading/scanning-endpoint'
import { noEndpointReason } from '../logic/no-endpoint'
import { scanNames } from '../logic/scan-names'
import type { Top } from '../logic/top'
import { holdsAddPane, useScanQueue, type RunningScan, type Scan } from '../stores/scan-queue'
import { failScan } from './fail-scan'
import { finishAnyEdit } from './finish-any-edit'
import { showAddPane } from './open-add'
import { leaveOpenReceipt } from './receipt-actions'
import { putScan, removeScan } from './scan-queue'
import { cannotReadOwnData, showNextProposal } from './show-proposal'

const mostAtOnce = 3

/** Each receipt with its photos. They join the queue, and change nothing else while it holds the add pane. */
export const scanReceipts = (receipts: File[][], top: Top) =>
  changeQueue((queue) => [
    ...queue,
    ...receipts.map((files) => ({
      id: crypto.randomUUID(),
      state: 'waiting' as const,
      files,
      top,
    })),
  ])

/** The same photos, with the endpoint, the date and the wallet as they are now. */
export const scanAgain = ({ id, files }: Scan, top: Top) =>
  changeQueue((queue) =>
    queue.map((scan) =>
      scan.id === id && scan.state === 'failed' ? { id, files, top, state: 'waiting' } : scan,
    ),
  )

async function changeQueue(change: (queue: Scan[]) => Scan[]) {
  const isHeld = holdsAddPane(useScanQueue.getState())
  if (!isHeld) {
    await finishAnyEdit()
    showAddPane()
    startPaneOnceShown(2)
  }
  useScanQueue.setState(({ queue }) => ({ queue: change(queue) }))
  startWaiting(isHeld ? undefined : leaveOpenReceipt())
}

/** As many as may run beside those that do. */
function startWaiting(receiptLeft?: Promise<unknown>) {
  const { queue } = useScanQueue.getState()
  const free = mostAtOnce - queue.filter(({ state }) => state === 'running').length
  const next = queue.filter((scan) => scan.state === 'waiting').slice(0, free)
  for (const { id, files, top } of next) {
    void run({ id, files, top, state: 'running', startedAt: Date.now() }, receiptLeft)
  }
}

/** Until it is read, it fails, or it is taken out of the queue, whoever does that. */
async function run(scan: RunningScan, receiptLeft: Promise<unknown> | undefined) {
  putScan(scan)
  const stop = new AbortController()
  const unsubscribe = useScanQueue.subscribe(({ queue }) => {
    if (!queue.includes(scan)) {
      stop.abort()
    }
  })
  await receiptLeft
  const result = await read(scan, stop.signal)
  if (result && !stop.signal.aborted) {
    if (result.ok) {
      const { id, files, top, startedAt } = scan
      putScan({ id, files, top, startedAt, state: 'ready', reading: result.reading })
    } else {
      failScan(scan, result.reason)
    }
  }
  unsubscribe()
  startWaiting()
  await showNextProposal()
}

async function read({ files }: RunningScan, stop: AbortSignal) {
  try {
    // A receipt that waited is sent to the endpoint that is set by now.
    const [saved] = await scanningEndpointQuery.execute()
    const endpoint = readEndpoint(saved?.value)
    if (!isReadyToScan(endpoint)) {
      return { ok: false as const, reason: noEndpointReason }
    }
    const names = scanNames(await readScanLists())
    return await scanReceipt({ endpoint, files, names, stop })
  } catch (error) {
    console.error('Could not scan', error)
    return { ok: false as const, reason: cannotReadOwnData }
  }
}

/** Only this one: the next one that runs or is ready shows in its place. */
export function stopScan(id: string) {
  if (!holdsAddPane(useScanQueue.getState(), id)) {
    // The quick line comes back with the add pane.
    moveToPaneOnceShown(3)
  }
  removeScan(id)
  startWaiting()
  void showNextProposal()
}

/** From the add pane, where the receipt can be typed by hand. */
export function removeFailedScan(id: string) {
  removeScan(id)
  moveToPane(3)
}
