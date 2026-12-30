import { create } from 'zustand'
import type { Reading } from '@/shared/receipt-reading/reading'
import type { Proposal } from '../logic/proposal-warnings'
import type { Top } from '../logic/top'

interface Chosen {
  id: string
  /** The photos of one receipt, which "Scan again" reads again. They are kept nowhere else. */
  files: File[]
  top: Top
}

interface WaitingScan extends Chosen {
  state: 'waiting'
}

/** Its request ends when this object is no longer in the queue. */
export interface RunningScan extends Chosen {
  state: 'running'
  /** In milliseconds, as `Date.now`. */
  startedAt: number
}

export interface FailedScan extends Chosen {
  state: 'failed'
  /** The sentence of the reader. */
  reason: string
}

/** Read, and waits for its turn. Its rows are built only then, as the receipts before it add names and matches. */
export interface ReadyScan extends Chosen {
  state: 'ready'
  reading: Reading
  startedAt: number
  /** Its rows are being built. */
  isOpening?: boolean
}

/** Its proposal shows. There is at most one. */
interface OpenScan extends Chosen, Proposal {
  state: 'open'
  /** In milliseconds, as `performance.now`. */
  shownAt: number
}

export type Scan = WaitingScan | RunningScan | FailedScan | ReadyScan | OpenScan

/** The scanned receipts of this tab, which are kept nowhere else. */
export const useScanQueue = create<{ queue: Scan[] }>(() => ({ queue: [] }))

type State = ReturnType<typeof useScanQueue.getState>

/** Undefined while no proposal is open. */
export const openProposal = ({ queue }: State) => queue.find((scan) => scan.state === 'open')

const shownFirst = ['open', 'ready', 'running', 'waiting', 'failed'] as const

/** The one whose photo shows and that has the add pane. */
export const shownScan = ({ queue }: State) =>
  shownFirst.map((state) => queue.find((scan) => scan.state === state)).find(Boolean)

/**
 * Until all have failed or are gone, nothing is typed by hand and no receipt shows as open. With
 * an id, whether it stays so without that scan.
 */
export const holdsAddPane = ({ queue }: State, withoutId?: string) =>
  queue.some(({ id, state }) => state !== 'failed' && id !== withoutId)

/** Receipts are read or wait for it, and no proposal has the add pane yet. */
export const readsReceipts = (state: State) => holdsAddPane(state) && !openProposal(state)
