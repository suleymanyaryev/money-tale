// PROTOTYPE (receipt scanning), variant B, "Lens and checklist": the grid keeps the whole width.
// Under it a lens shows only the printed line of the selected row, cut out of the photo, beside a
// list of what to look at before accepting. The whole photo opens over the pane with P. A running
// or failed scan is a strip over the pane as it is today, so typing goes on meanwhile.
import { useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { showProtoState, useProto } from '@/shared/prototype-scan/prototype-bar'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Kbd } from '@/shared/ui/kbd'
import { fakeRows, queue, reasonNames, receipt, toCheck, unplaced } from './fake'
import {
  acceptedText,
  Actions,
  clock,
  DiscardDialog,
  FailText,
  FileChoice,
  Lens,
  mark,
  Photo,
  printedTotal,
  ProposalGrid,
  ShopValue,
  Spinner,
  useElapsed,
  useScan,
  useStream,
  ZoomButtons,
} from './parts'
import type { VariantProps } from './variant-props'

/** A strip over the pane as the app draws it. */
function OverReal({ strip, real }: { strip: ReactNode; real: ReactNode }) {
  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      {strip}
      <div className="min-h-0">{real}</div>
    </div>
  )
}

const chip = 'inline-flex min-h-11 items-center gap-1.5 rounded-ui border border-field bg-surface px-2 text-[13px] hover:bg-tint lg:min-h-7'

function Item({ done, children }: { done?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden
        className={cn(
          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] font-bold',
          done ? 'bg-(--color-success) text-(--color-on-success)' : mark,
        )}
      >
        {done ? <Check size={11} /> : '!'}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  )
}

export function VariantB({ state, wallet, newShop, real }: VariantProps) {
  const scan = useScan(state)
  const [long, setLong] = useState(false)
  const [confirmed, setConfirmed] = useState(new Set<string>())
  const whole = useProto((proto) => proto.flags.photo ?? false)
  const [photoOpen, setPhotoOpen] = useState(whole)
  const [zoom, setZoom] = useState(1)
  const elapsed = useElapsed()
  const count = useStream()

  if (state === 'files') {
    return (
      <>
        {real}
        <Dialog
          title="Scan 3 files"
          onClose={() => showProtoState('off')}
          footer={
            <>
              <Button onClick={() => showProtoState('off')}>Cancel</Button>
              <Button primary onClick={() => showProtoState('running')}>
                Scan
              </Button>
            </>
          }
        >
          <FileChoice long={long} onLong={setLong} />
        </Dialog>
      </>
    )
  }
  if (state === 'running') {
    return (
      <OverReal
        real={real}
        strip={
          <div role="status" className="relative flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-edge bg-notice-soft px-3 py-1.5 text-[13px]">
            <Spinner />
            <span className="min-w-0 flex-1">
              <b>Reading 3 receipts:</b> 1 ready, 2 running · {count} lines so far ·{' '}
              <span className="tabular-nums">{clock(elapsed)} of 3:00</span>
            </span>
            <Button className="lg:min-h-6.5" onClick={() => showProtoState('proposal')}>
              Show the first
            </Button>
            <Button className="lg:min-h-6.5" onClick={() => showProtoState('off')}>
              Stop
            </Button>
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" style={{ right: `${100 - (elapsed / 180) * 100}%` }} />
          </div>
        }
      />
    )
  }
  if (state === 'failed' || state === 'nokey') {
    return (
      <OverReal
        real={real}
        strip={
          <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-danger-edge bg-danger-soft px-3 py-1.5 text-[13px]">
            <span className="flex min-w-0 flex-1 flex-wrap gap-x-2">
              <FailText kind={state} />
            </span>
            {state === 'failed' && (
              <Button className="lg:min-h-6.5" onClick={() => showProtoState('running')}>
                Scan again
              </Button>
            )}
            <Button className="lg:min-h-6.5" onClick={() => showProtoState('off')}>
              Dismiss
            </Button>
          </div>
        }
      />
    )
  }

  const left = toCheck.filter(({ id }) => !confirmed.has(id))
  const checks = confirmed.has(scan.row.id) ? [] : scan.row.reasons
  function next() {
    const after = left.find(({ id }) => fakeRows.findIndex((row) => row.id === id) > scan.selected) ?? left[0]
    if (after) {
      scan.setSelected(fakeRows.indexOf(after))
    }
  }
  function confirm() {
    setConfirmed(new Set([...confirmed, scan.row.id]))
    const after = left.find(({ id }) => id !== scan.row.id && fakeRows.findIndex((row) => row.id === id) > scan.selected)
    if (after) {
      scan.setSelected(fakeRows.indexOf(after))
    }
  }

  return (
    <div
      className="@container/scan relative grid h-full grid-rows-[auto_minmax(0,1fr)_auto] bg-page"
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) {
          return
        }
        if (event.key === 'n') {
          next()
        } else if (event.key === 'c') {
          confirm()
        } else if (event.key === 'p') {
          setPhotoOpen(!photoOpen)
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-edge bg-surface px-3 py-2">
        <span className="rounded-sm bg-tint px-1 text-xs text-muted">scan, not saved</span>
        <button type="button" className={chip}>
          <ShopValue isNew={newShop} />
        </button>
        <button type="button" className={chip}>
          {receipt.date}
        </button>
        <button type="button" className={chip}>
          {wallet}
        </button>
        <button type="button" className={cn(chip, 'tabular-nums')}>
          <span className="text-muted">Printed</span> {printedTotal(scan.warned)}
          {scan.warned ? (
            <b className="text-danger">5.00 too much</b>
          ) : (
            <b className="text-good">matches</b>
          )}
        </button>
        {scan.queued && (
          <span className="ml-auto flex items-center gap-1 text-[13px]">
            <button type="button" aria-label="Previous receipt" className={cn(chip, 'px-1.5')}>
              <ChevronLeft size={14} aria-hidden />
            </button>
            <b className="px-1 whitespace-nowrap">1 of 3</b>
            <button type="button" aria-label="Next receipt" className={cn(chip, 'px-1.5')}>
              <ChevronRight size={14} aria-hidden />
            </button>
          </span>
        )}
      </div>

      <div className="@container min-h-0 overflow-auto px-3">
        <ProposalGrid
          rows={fakeRows}
          selected={scan.selected}
          onSelect={scan.setSelected}
          marks="gutter"
          confirmed={confirmed}
        />
      </div>

      <div className="grid max-h-[55cqh] gap-x-4 gap-y-3 overflow-y-auto border-t border-edge bg-surface p-3 @min-[640px]/scan:max-h-none @min-[640px]/scan:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-label="Printed line" className="grid content-start gap-1.5">
          <p className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              Line {scan.selected + 1} of 12 as printed · photo {scan.row.photo + 1} of 2
            </span>
            <Button className="lg:min-h-6.5" onClick={() => setPhotoOpen(true)}>
              Whole photo <Kbd shortcut="p" />
            </Button>
          </p>
          <Lens row={scan.row} className="w-full max-w-[520px]" />
          {checks.length > 0 ? (
            <div className="grid gap-1.5 rounded-ui bg-caution-soft px-2 py-1.5 text-[13px]">
              <span>
                <b className={cn('mr-1.5 rounded-sm px-1 text-[11px]', mark)}>
                  check this: {checks.map((reason) => reasonNames[reason]).join(', ')}
                </b>
                {scan.row.why}
              </span>
              <span className="flex flex-wrap gap-2">
                <Button className="lg:min-h-6.5" onClick={confirm}>
                  Looks right <Kbd shortcut="c" />
                </Button>
                <Button className="lg:min-h-6.5" onClick={next}>
                  Next to check <Kbd shortcut="n" />
                </Button>
              </span>
            </div>
          ) : (
            <p className="text-[13px] text-muted">
              {confirmed.has(scan.row.id) ? 'Looked at.' : 'Matched an earlier line at this shop: nothing to check.'}{' '}
              {left.length > 0 && (
                <button type="button" className="text-anchor underline" onClick={next}>
                  Next to check
                </button>
              )}
            </p>
          )}
        </section>

        <section aria-label="Before you accept" className="grid content-start gap-2 text-[13px]">
          <ul className="grid gap-1.5">
            <Item done={left.length === 0}>
              {left.length === 0 ? 'Every marked row was looked at' : <b>{left.length} rows to check</b>}
              <span className="text-muted"> · they do not block Accept</span>
            </Item>
            {scan.warned && (
              <>
                <Item>
                  <b>Discount on the whole receipt</b> “Arzanladyş (karta) −5,00”: not spread over the rows.
                </Item>
                <Item>
                  <b>2 lines not placed</b>
                  <span className="block font-mono text-xs whitespace-pre-wrap text-muted">{unplaced.join('\n')}</span>
                </Item>
                <Item>
                  <b>Same shop, date and printed total</b> as a saved receipt.{' '}
                  <button type="button" className="text-anchor underline">
                    Show it
                  </button>
                </Item>
              </>
            )}
          </ul>
          {scan.queued && (
            <ul aria-label="Waiting" className="grid gap-1 border-t border-edge pt-2">
              <li className="flex items-center gap-2">
                <Spinner />
                <span className="min-w-0 flex-1 truncate">
                  <b>{queue[1]!.name}</b> <span className="text-muted">reading · 0:48 of 3:00</span>
                </span>
                <Button className="lg:min-h-6.5">Stop</Button>
              </li>
              <li className="flex items-start gap-2">
                <span className="min-w-0 flex-1">
                  <b className="text-danger">{queue[2]!.name} failed.</b> {queue[2]!.detail}
                </span>
                <Button className="lg:min-h-6.5">Scan again</Button>
              </li>
            </ul>
          )}
          {scan.accepted && <p className="text-xs text-muted">{acceptedText}</p>}
          <Actions onAccept={scan.accept} onDiscard={() => scan.setDiscarding(true)} />
        </section>
      </div>

      {photoOpen && (
        <section aria-label="Whole photo" className="absolute inset-0 z-21 grid grid-rows-[auto_minmax(0,1fr)] bg-page">
          <p className="flex items-center justify-between gap-2 border-b border-edge bg-surface px-3 py-1.5 text-[13px]">
            <span>
              <b>Photo, 2 files</b> <span className="text-muted">· the line of row {scan.selected + 1} is marked</span>
            </span>
            <span className="flex items-center gap-2">
              <ZoomButtons zoom={zoom} onZoom={setZoom} />
              <Button className="lg:min-h-7" onClick={() => setPhotoOpen(false)}>
                Back to the rows <Kbd shortcut="p" />
              </Button>
            </span>
          </p>
          <Photo row={scan.row} zoom={zoom} className="mx-auto min-h-0 w-full max-w-2xl" />
        </section>
      )}
      {scan.discarding && <DiscardDialog onClose={() => scan.setDiscarding(false)} />}
    </div>
  )
}
