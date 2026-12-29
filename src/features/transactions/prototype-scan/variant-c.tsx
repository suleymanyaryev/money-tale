// PROTOTYPE (receipt scanning), variant C, "Photo takes the list": while a scan is checked the
// photo covers the list pane on the left, as high as the window, and the add pane keeps the look of
// an open receipt. The warnings stand in the grid where they are on the paper, the reason of a mark
// is a second line in its row, and the queue is a rail of pictures over the photo. Below the
// desktop width, where the list is not beside the pane, the photo is a second tab.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'
import { showProtoState } from '@/shared/prototype-scan/prototype-bar'
import { Button } from '@/shared/ui/button'
import { useDesktop } from '@/shared/ui/use-desktop'
import { fakeFiles, fakeRows, photos, queue, receipt, toCheck, unplaced } from './fake'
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
  useElapsed,
  useScan,
  useStream,
  ZoomButtons,
} from './parts'
import type { VariantProps } from './variant-props'

/** Over the list pane, which the page keeps mounted under it. */
function OverList({ children }: { children: React.ReactNode }) {
  const [pane, setPane] = useState<Element | null>(null)
  useEffect(() => setPane(document.querySelector('[data-pane="1"]')), [])
  return pane && createPortal(<div className="absolute inset-0 z-21 grid bg-sunk">{children}</div>, pane)
}

function Rail() {
  return (
    <div className="border-b border-edge bg-surface px-2 py-1.5">
      <ul aria-label="Scanned receipts" className="flex gap-2">
        {queue.map(({ name, status }) => (
          <li
            key={name}
            className={cn(
              'grid w-24 gap-0.5 rounded-ui border p-1 text-[11px] leading-tight',
              status === 'shown' ? 'border-accent bg-tint' : 'border-edge',
              status === 'failed' && 'border-danger-edge bg-danger-soft',
            )}
          >
            <span className="relative block h-12 overflow-hidden rounded-sm bg-white">
              <img src={photos[0]!.src} alt="" className={cn('w-full', status !== 'shown' && 'opacity-50')} />
              {status === 'running' && (
                <span className="absolute inset-0 grid place-items-center">
                  <Spinner />
                </span>
              )}
            </span>
            <b className="truncate">{status === 'shown' ? receipt.shop : name}</b>
            <span className={status === 'failed' ? 'text-danger' : 'text-muted'}>
              {{ shown: 'shown · 5 to check', running: 'reading · 0:48', failed: 'failed' }[status]}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="min-w-0 flex-1">
          <b className="text-danger">IMG_2292.jpg:</b> {queue[2]!.detail}
        </span>
        <Button className="lg:min-h-6.5">Scan again</Button>
      </p>
    </div>
  )
}

export function VariantC({ state, wallet, newShop }: VariantProps) {
  const scan = useScan(state)
  const desktop = useDesktop()
  const [long, setLong] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [tab, setTab] = useState<'rows' | 'photo'>('rows')
  const elapsed = useElapsed()
  const count = useStream()
  const running = state === 'running'
  const rows = running ? fakeRows.slice(0, count) : fakeRows

  const photoPane = (
    <div className="grid min-h-0 grid-rows-[auto_auto_minmax(0,1fr)]">
      <p className="flex items-center justify-between gap-2 border-b border-edge bg-surface px-3 py-1.5 text-[13px]">
        <span>
          <b>{state === 'files' ? 'Chosen files' : 'Receipt photo'}</b>{' '}
          <span className="text-muted">{state === 'files' ? '' : '· 2 files'}</span>
        </span>
        {state !== 'files' && <ZoomButtons zoom={zoom} onZoom={setZoom} />}
      </p>
      {scan.queued ? <Rail /> : <span />}
      {state === 'files' ? (
        <div className="min-h-0 overflow-auto p-3">
          <ul className={cn('mx-auto grid max-w-64', long ? 'gap-0 rounded-ui ring-2 ring-accent' : 'gap-3')}>
            {fakeFiles.map(({ name }, index) => (
              <li key={name} className="relative overflow-hidden rounded-sm bg-white shadow">
                <img src={photos[0]!.src} alt={name} className="h-44 w-full object-cover object-top [[data-theme=dark]_&]:brightness-85" />
                <span className="absolute top-1 left-1 rounded-sm bg-black/60 px-1 text-[11px] text-[#fff]">
                  {long ? `Photo ${index + 1} of 3` : `Receipt ${index + 1}`} · {name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Photo
          row={scan.isProposal ? scan.row : undefined}
          read={running ? rows : []}
          zoom={zoom}
          className="min-h-0"
        />
      )}
    </div>
  )

  const body =
    state === 'files' ? (
      <section aria-label="Scan receipts" className="mx-auto mt-6 grid w-[calc(100%-2rem)] max-w-md content-start gap-3 lg:mt-12">
        <h2 className="text-lg font-bold">Scan 3 files</h2>
        <FileChoice long={long} onLong={setLong} />
        <span className="flex justify-end gap-2">
          <Button>Cancel</Button>
          <Button primary onClick={() => showProtoState('running')}>
            Scan
          </Button>
        </span>
      </section>
    ) : state === 'failed' || state === 'nokey' ? (
      <section role="alert" className="mx-auto mt-6 grid w-[calc(100%-2rem)] max-w-md content-start gap-3 rounded-xl border border-danger-edge bg-surface p-4 lg:mt-12">
        <FailText kind={state} />
        <span className="flex flex-wrap justify-end gap-2">
          {state === 'failed' && <Button onClick={() => showProtoState('running')}>Scan again</Button>}
          <Button primary onClick={() => showProtoState('off')}>
            Type it by hand
          </Button>
        </span>
      </section>
    ) : (
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="@container border-b border-edge bg-surface">
          {scan.warned && (
            <p role="status" className="flex flex-wrap items-center gap-2 border-b border-(--color-warning-border) bg-caution-soft px-4 py-1 text-[13px]">
              <span className="min-w-0 flex-1">
                <b>A saved receipt has the same shop, date and printed total.</b> Accepting adds a second one.
              </span>
              <Button className="lg:min-h-6.5">Show it</Button>
            </p>
          )}
          <div className="grid gap-x-4 gap-y-2 px-4 py-2 @xl:grid-cols-[minmax(0,1fr)_230px]">
            <div className="grid content-start gap-x-4 gap-y-1.5 border-field @md:grid-cols-2 @xl:border-r-2 @xl:border-dashed @xl:pr-4">
              <Field label="Shop" value={<ShopValue isNew={newShop} />} className="@md:col-span-2" />
              <Field label="Date" value={running && count < 7 ? '' : receipt.date} />
              <Field label="Wallet" value={wallet} />
            </div>
            <div className="grid content-start gap-1.5 text-[13px]">
              <p className="flex items-baseline justify-between gap-2 text-muted">
                {rows.length} lines, paid <b className="text-ink tabular-nums">{running ? '…' : receipt.lines}</b>
              </p>
              <Field label="Printed total" value={running ? '' : printedTotal(scan.warned)} right className="grid-cols-[84px_minmax(0,1fr)]" />
              <span
                className={cn(
                  'rounded-ui border border-current text-center text-sm leading-5 font-bold tabular-nums',
                  running ? 'text-muted' : scan.warned ? 'text-danger' : 'text-good',
                )}
              >
                {running ? 'reading…' : scan.warned ? '5.00 TMT too much' : 'matches'}
              </span>
            </div>
          </div>
        </div>

        {tab === 'photo' && !desktop ? (
          <Photo row={scan.row} zoom={zoom} className="min-h-0" />
        ) : (
          <div className="@container m-2 min-h-0 overflow-auto rounded-ui border-2 border-dashed border-(--color-warning-border) px-2">
            <ProposalGrid
              rows={rows}
              selected={running ? -1 : scan.selected}
              onSelect={scan.setSelected}
              marks="inline"
              reading={running}
              foot={
                scan.warned && (
                  <tfoot className="text-[13px]">
                    <tr className="h-9 border-b border-edge bg-caution-soft">
                      <td className="px-1" colSpan={3}>
                        <b>Discount on the whole receipt</b>{' '}
                        <span className="text-muted">Arzanladyş (karta) · not spread over the rows</span>
                      </td>
                      <td className="px-1 text-right tabular-nums">-5.00 TMT</td>
                      <td className="@max-[430px]:hidden" />
                    </tr>
                    {unplaced.map((line) => (
                      <tr key={line} className="h-8 border-b border-edge bg-caution-soft">
                        <td className="px-1" colSpan={5}>
                          <b>Not placed in any row</b>{' '}
                          <span className="font-mono text-xs whitespace-pre">{line}</span>
                        </td>
                      </tr>
                    ))}
                  </tfoot>
                )
              }
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-edge bg-surface px-3 py-2.5">
          {running ? (
            <>
              <span className="flex items-center gap-2 text-[13px]">
                <Spinner /> Reading: {count} lines so far ·{' '}
                <span className="tabular-nums">{clock(elapsed)} of 3:00</span>
              </span>
              <Button onClick={() => showProtoState('files')}>Stop</Button>
            </>
          ) : (
            <>
              <span className="min-w-0 text-[13px] text-muted">
                {scan.accepted ? acceptedText : `Proposal, nothing saved yet · ${toCheck.length} rows to check`}
              </span>
              <Actions onAccept={scan.accept} onDiscard={() => scan.setDiscarding(true)} />
            </>
          )}
        </div>
      </div>
    )

  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)] bg-page">
      {desktop ? (
        <span />
      ) : (
        <div role="tablist" aria-label="Rows or photo" className={cn('grid grid-cols-2 gap-1 p-2', !scan.isProposal && 'hidden')}>
          {(['rows', 'photo'] as const).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === name}
              onClick={() => setTab(name)}
              className={cn(
                'min-h-11 rounded-ui border border-field',
                tab === name ? 'border-accent bg-surface font-semibold' : 'text-muted',
              )}
            >
              {name === 'rows' ? `Rows · ${toCheck.length} to check` : 'Photo'}
            </button>
          ))}
        </div>
      )}
      <div className="min-h-0 overflow-y-auto">{body}</div>
      {desktop && state !== 'nokey' && <OverList>{photoPane}</OverList>}
      {scan.discarding && <DiscardDialog onClose={() => scan.setDiscarding(false)} />}
    </div>
  )
}
