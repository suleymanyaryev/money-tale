import { expect, fn, mocked, waitFor } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import type { Scan } from '../stores/scan-queue'
import { ScanRail } from './scan-rail'
import { storyReceipt } from './story-receipt'

const now = new Date(2026, 11, 20, 18, 4)
const top = { date: '2026-12-20', walletId: 'cash' }
const chosen = (id: string, ...names: string[]) => ({
  id,
  top,
  files: names.map((name) => storyReceipt('CORNER SHOP', 600, name)),
})

const header = {
  shopId: null,
  date: '2026-12-20',
  walletId: 'cash',
  printedTotal: null,
  eventId: null,
  personIds: [],
  tagIds: [],
  note: '',
}
const warnings = { discount: undefined, unplaced: [], doubts: [] }
const reading = {
  shop: null,
  date: null,
  total: null,
  lines: [],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
}
const startedAt = now.getTime() - 48_000

const open: Scan = {
  ...chosen('1', 'IMG_2290.jpg'),
  state: 'open',
  header,
  rows: [],
  warnings,
  shownAt: 0,
}
const running: Scan = { ...chosen('2', 'IMG_2291.heic'), state: 'running', startedAt }
const failed: Scan = {
  ...chosen('3', 'IMG_2292.jpg'),
  state: 'failed',
  reason: 'The reply was cut off at the limit on reply tokens.',
}
const ready: Scan = { ...chosen('4', 'IMG_2293.jpg'), state: 'ready', startedAt, reading }
const waiting: Scan = { ...chosen('5', 'IMG_2294.jpg', 'IMG_2295.jpg'), state: 'waiting' }

const meta = preview.meta({
  component: ScanRail,
  args: {
    queue: [open, running, failed, ready, waiting],
    shownId: '1',
    top,
    onKeyDown: fn(),
    onLeave: fn(),
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
    const real = Date.now
    Date.now = () => now.getTime()
    return () => {
      Date.now = real
    }
  },
  decorators: [(Story) => <div className="grid w-[370px] max-w-full">{Story()}</div>, withRouter],
  parameters: { layout: 'fullscreen' },
})

/** One receipt in each state. */
export const EachState = meta.story({
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('shown')).toBeVisible()
    await expect(canvas.getByText('0:48')).toBeVisible()
    await expect(canvas.getByText('ready')).toBeVisible()
    await expect(canvas.getByText('waiting')).toBeInTheDocument()
    await expect(canvas.getByText(/The reply was cut off/)).toBeInTheDocument()
    const pictures = [...canvasElement.querySelectorAll('img')]
    await waitFor(() => expect(pictures.every((one) => one.naturalWidth === 400)).toBe(true))
  },
})

export const Running = meta.story({
  args: { queue: [running, { ...running, id: '6' }, waiting], shownId: '2' },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText(/0:48/)).toHaveLength(2)
  },
})

/** The first one shows, as none of the others has the pane. */
export const AllFailed = meta.story({
  args: { queue: [failed, { ...failed, id: '7' }, { ...failed, id: '8' }], shownId: '3' },
  play: async ({ canvas }) => {
    const buttons = await canvas.findAllByRole('button', { name: 'Scan again: IMG_2292.jpg' })
    await expect(buttons).toHaveLength(3)
  },
})
