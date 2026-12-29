// PROTOTYPE (receipt scanning), variant A, "Photo column": the proposal takes the whole pane; the
// photo is a column beside the grid (a band above it when the pane is narrow), the warnings are a
// strip over the grid, and the queue is a row of tabs.
import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { showProtoState } from '@/shared/prototype-scan/prototype-bar'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { fakeRows, queue, receipt, toCheck, unplaced } from './fake'
import {
  acceptedText,
  Actions,
  clock,
  DiscardDialog,
  FailText,
  Field,
  FileChoice,
  Photo,
  printedTotal,
  ProposalGrid,
  ShopValue,
  Spinner,
  TotalLine,
  useElapsed,
  useScan,
  useStream,
  ZoomButtons,
} from './parts'
import type { VariantProps } from './variant-props'

const card = 'mx-auto mt-6 grid w-[calc(100%-2rem)] max-w-md gap-3 rounded-xl border border-field bg-surface p-4 lg:mt-12'

function Tabs() {
  return (
    <div className="border-b border-edge bg-sunk">
      <div role="tablist" aria-label="Scanned receipts" className="flex gap-1 overflow-x-auto px-3 pt-2">
        {queue.map(({ name, status, detail }) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={status === 'shown'}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-t-ui border border-b-0 border-edge px-3 text-[13px] whitespace-nowrap lg:min-h-8',
              status === 'shown' ? 'bg-surface font-semibold' : 'bg-page text-muted',
            )}
          >
            {status === 'running' && <Spinner />}
            {status === 'failed' && <TriangleAlert size={14} className="text-danger" aria-hidden />}
            {name}
            <span className={cn('text-xs font-normal', status === 'failed' ? 'text-danger' : 'text-muted')}>
              {status === 'failed' ? 'failed' : detail}
            </span>
          </button>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-edge bg-danger-soft px-3 py-1 text-[13px]">
        <span className="min-w-0 flex-1">
          <b className="text-danger">IMG_2292.jpg failed.</b> {queue[2]!.detail} Nothing was kept.
        </span>
        <Button className="lg:min-h-6.5">Scan again</Button>
        <Button className="lg:min-h-6.5">Dismiss</Button>
      </p>
    </div>
  )
}

function Warnings() {
  const line = 'flex items-start gap-2 px-3 py-1'
  const icon = <TriangleAlert size={14} className="mt-0.5 shrink-0 text-caution" aria-hidden />
  return (
    <div role="status" className="divide-y divide-(--color-warning-border) border-b border-(--color-warning-border) bg-caution-soft text-[13px]">
      <p className={line}>
        {icon}
        <span>
          <b>A discount on the whole receipt:</b> “Arzanladyş (karta) −5,00”. It is not spread over the
          rows.
        </span>
      </p>
      <div className={line}>
        {icon}
        <span>
          <b>2 printed lines were not placed in any row:</b>
          <span className="block font-mono text-xs whitespace-pre-wrap">{unplaced.join('\n')}</span>
        </span>
      </div>
      <p className={line}>
        {icon}
        <span className="min-w-0 flex-1">
          <b>A saved receipt has the same shop, date and printed total</b> ({receipt.shop}, 27 Dec,{' '}
          {receipt.printedTotal}). Accepting adds a second one.
        </span>
        <Button className="lg:min-h-6.5">Show it</Button>
      </p>
    </div>
  )
}

export function VariantA({ state, wallet, newShop }: VariantProps) {
  const scan = useScan(state)
  const [long, setLong] = useState(false)
  // Beside the grid the photo is a narrow column, so it starts enlarged.
  const [zoom, setZoom] = useState(() => (matchMedia('(min-width: 1214px)').matches ? 1.25 : 1))
  const [photoOpen, setPhotoOpen] = useState(true)
  const elapsed = useElapsed()
  const count = useStream()

  if (!scan.isProposal) {
    return (
      <div className="h-full overflow-y-auto bg-page">
        {state === 'files' && (
          <section aria-label="Scan receipts" className={card}>
            <h2 className="text-lg font-bold">Scan 3 files</h2>
            <FileChoice long={long} onLong={setLong} />
            <span className="flex justify-end gap-2">
              <Button>
                Cancel <Kbd shortcut="escape" />
              </Button>
              <Button primary onClick={() => showProtoState('running')}>
                Scan <Kbd shortcut="enter" />
              </Button>
            </span>
          </section>
        )}
        {state === 'running' && (
          <section aria-label="Scan running" className={card}>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Spinner /> Reading the receipt…
            </h2>
            <p className="text-muted">
              IMG_2290.jpg and 1 more photo, one long receipt. <b className="text-ink">{count} lines</b>{' '}
              so far.
            </p>
            <pre aria-hidden className="h-16 overflow-hidden rounded-ui bg-sunk px-2 py-1 text-xs leading-5 text-muted">
              {fakeRows
                .slice(Math.max(0, count - 3), count)
                .map(({ printed, amount }) => `${printed.padEnd(26)}${amount.padStart(7)}`)
                .join('\n')}
            </pre>
            <div
              role="progressbar"
              aria-label="Time used"
              aria-valuenow={elapsed}
              aria-valuemax={180}
              className="h-1.5 overflow-hidden rounded-full bg-tint"
            >
              <div className="h-full bg-accent" style={{ width: `${(elapsed / 180) * 100}%` }} />
            </div>
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted tabular-nums">
                {clock(elapsed)} of 3:00. At 3:00 the scan stops by itself.
              </span>
              <Button onClick={() => showProtoState('files')}>Stop</Button>
            </span>
          </section>
        )}
        {(state === 'failed' || state === 'nokey') && (
          <section role="alert" className={cn(card, 'border-danger-edge')}>
            <FailText kind={state} />
            <span className="flex flex-wrap justify-end gap-2">
              {state === 'failed' && <Button onClick={() => showProtoState('running')}>Scan again</Button>}
              <Button primary onClick={() => showProtoState('off')}>
                Type it by hand
              </Button>
            </span>
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="@container/scan grid h-full grid-rows-[auto_minmax(0,1fr)_auto] bg-page">
      <div>
        {scan.queued && <Tabs />}
        <div className="grid gap-1.5 border-b border-edge bg-surface px-3 py-2">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[13px]">
              <b>Scanned receipt</b>{' '}
              <span className="rounded-sm bg-tint px-1 text-xs text-muted">proposal, not saved</span>
            </span>
            <TotalLine discounted={scan.warned} />
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 @min-[640px]/scan:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
            <Field label="Shop" value={<ShopValue isNew={newShop} />} />
            <Field label="Date" value={receipt.date} />
            <Field label="Wallet" value={wallet} />
            <Field label="Printed total" value={printedTotal(scan.warned)} right />
          </div>
        </div>
        {scan.warned && <Warnings />}
      </div>

      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] @min-[640px]/scan:grid-cols-[minmax(0,1fr)_minmax(240px,34%)] @min-[640px]/scan:grid-rows-1">
        <section
          aria-label="Photo"
          className={cn(
            'grid min-h-0 grid-rows-[auto_minmax(0,1fr)] border-b border-edge @min-[640px]/scan:order-last @min-[640px]/scan:border-b-0 @min-[640px]/scan:border-l',
            photoOpen ? 'h-44 @min-[640px]/scan:h-auto' : '@min-[640px]/scan:h-auto',
          )}
        >
          <p className="flex items-center justify-between gap-2 px-2 py-1 text-xs text-muted">
            <span>Photo, 2 files · follows the row</span>
            <span className="flex items-center gap-2">
              <button type="button" className="underline @min-[640px]/scan:hidden" onClick={() => setPhotoOpen(!photoOpen)}>
                {photoOpen ? 'Fold' : 'Show'}
              </button>
              <ZoomButtons zoom={zoom} onZoom={setZoom} />
            </span>
          </p>
          <Photo
            row={scan.row}
            zoom={zoom}
            className={cn('min-h-0', !photoOpen && 'hidden @min-[640px]/scan:block')}
          />
        </section>
        <div className="@container grid min-h-0 grid-rows-[minmax(0,1fr)_auto]">
          <div className="min-h-0 overflow-auto px-3">
            <ProposalGrid rows={fakeRows} selected={scan.selected} onSelect={scan.setSelected} marks="chip" />
          </div>
          {scan.row.why && (
            <p role="status" className="px-4 py-1 text-xs font-semibold text-caution">
              Check this: {scan.row.why}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-edge bg-surface px-3 py-2.5">
        <span className="min-w-0 text-[13px] text-muted">
          {scan.accepted ? acceptedText : `12 rows · ${toCheck.length} to check, which do not block Accept`}
        </span>
        <Actions onAccept={scan.accept} onDiscard={() => scan.setDiscarding(true)} />
      </div>
      {scan.discarding && <DiscardDialog onClose={() => scan.setDiscarding(false)} />}
    </div>
  )
}
