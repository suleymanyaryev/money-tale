// PROTOTYPE (receipt scanning): pieces the three variants share. Each variant lays them out itself.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Kbd } from '@/shared/ui/kbd'
import { failures, fakeFiles, fakeRows, photos, reasonNames, receipt, type FakeRow } from './fake'

export const mark = 'bg-(--color-attention) text-(--color-on-attention)'

/** Seconds since the state was shown, starting at a made-up 41. */
export function useElapsed(from = 41) {
  const [seconds, setSeconds] = useState(from)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((now) => (now >= 180 ? from : now + 1)), 1000)
    return () => clearInterval(timer)
  }, [from])
  return seconds
}
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** How many lines the faked stream has given so far. */
export function useStream(from = 5) {
  const [count, setCount] = useState(from)
  useEffect(() => {
    const timer = setInterval(
      () => setCount((now) => (now >= fakeRows.length ? now : now + 1)),
      1400,
    )
    return () => clearInterval(timer)
  }, [])
  return count
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-3.5 shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent"
    />
  )
}

const cols = ['item', 'qty', 'unit', 'amount', 'category'] as const

interface ProposalGridProps {
  rows: FakeRow[]
  selected: number
  onSelect: (row: number) => void
  /** How "check this" shows. */
  marks: 'chip' | 'gutter' | 'inline'
  /** Rows the user has looked at: their mark is gone. */
  confirmed?: Set<string>
  /** A last row that says the reader is still at work. */
  reading?: boolean
  foot?: ReactNode
  className?: string
}

/** Looks like the grid of "Just entered", with made-up rows that cannot be edited. */
export function ProposalGrid({
  rows,
  selected,
  onSelect,
  marks,
  confirmed,
  reading,
  foot,
  className,
}: ProposalGridProps) {
  const [col, setCol] = useState(0)
  const cellRef = useRef<HTMLTableCellElement>(null)
  const hadFocus = useRef(false)
  useEffect(() => {
    if (hadFocus.current) {
      cellRef.current?.focus()
    }
    cellRef.current?.scrollIntoView({ block: 'nearest' })
  }, [selected, col])
  return (
    <table
      role="grid"
      aria-label="Proposed rows"
      onFocus={() => (hadFocus.current = true)}
      onBlur={() => (hadFocus.current = false)}
      onKeyDown={(event) => {
        const by = { ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 }[event.key]
        const side = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
        if (by) {
          event.preventDefault()
          onSelect(Math.min(rows.length - 1, Math.max(0, selected + by)))
        } else if (side) {
          event.preventDefault()
          setCol(Math.min(cols.length - 1, Math.max(0, col + side)))
        }
      }}
      className={cn('w-full text-left lg:text-[13px]', className)}
    >
      <thead className="sticky top-0 z-10 bg-page text-xs text-muted">
        <tr className="h-8">
          {marks === 'gutter' && <td className="w-7" />}
          <th scope="col" className="px-1 py-1.5 font-normal">
            Item
          </th>
          <th scope="col" className="border-l border-edge px-1 text-right font-normal">
            Qty
          </th>
          <th scope="col" className="border-r border-edge px-1 font-normal">
            Unit
          </th>
          <th scope="col" className="px-1 text-right font-normal">
            Amount
          </th>
          <th scope="col" className="px-1 font-normal @max-[430px]:hidden">
            Category
          </th>
          {marks === 'chip' && <td />}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => {
          const checks = confirmed?.has(row.id) ? [] : row.reasons
          const cell = (field: (typeof cols)[number], extra: string, content: ReactNode) => {
            const isSelected = index === selected && cols[col] === field
            return (
              <td
                ref={isSelected ? cellRef : undefined}
                role="gridcell"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                onFocus={() => {
                  onSelect(index)
                  setCol(cols.indexOf(field))
                }}
                className={cn(
                  'relative px-1 outline-none',
                  extra,
                  checks.length > 0 && row.doubted === field && 'bg-caution-soft',
                  isSelected && 'bg-tint ring-2 ring-accent ring-inset',
                )}
              >
                {content}
              </td>
            )
          }
          return (
            <Fragment key={row.id}>
            <tr
              data-row={row.id}
              className={cn(
                'h-10 border-edge',
                index === selected && 'bg-tint/50',
                !(marks === 'inline' && checks.length > 0) && 'border-b',
              )}
            >
              {marks === 'gutter' && (
                <td className="w-7 text-center">
                  {checks.length > 0 && (
                    <span
                      title={checks.map((reason) => reasonNames[reason]).join(', ')}
                      className={cn('inline-grid size-5 place-items-center rounded-full text-xs font-bold', mark)}
                    >
                      ?
                    </span>
                  )}
                  {confirmed?.has(row.id) && <span className="text-good">✓</span>}
                </td>
              )}
              {cell(
                'item',
                'w-[32%] max-w-0 font-semibold @max-[430px]:w-[40%]',
                <>
                  <span className="block truncate">
                    {row.create ? (
                      <>
                        <span className="font-normal text-muted">Create </span>“{row.item}”
                      </>
                    ) : (
                      row.item
                    )}
                  </span>
                </>,
              )}
              {cell('qty', 'border-l border-edge text-right tabular-nums', row.qty)}
              {cell('unit', 'border-r border-edge', row.unit)}
              {cell(
                'amount',
                'text-right whitespace-nowrap tabular-nums',
                <>
                  {row.before && (
                    <span className="mr-1.5 text-[11px] text-muted">
                      <s>{row.before}</s> −{(Number(row.before) - Number(row.amount)).toFixed(2)}
                    </span>
                  )}
                  -{row.amount} TMT
                </>,
              )}
              {cell(
                'category',
                'w-[21%] max-w-0 @max-[430px]:hidden',
                <span className="flex items-center gap-1.5 font-semibold">
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ background: row.color }} />
                  <span className="truncate">{row.category}</span>
                </span>,
              )}
              {marks === 'chip' && (
                <td className="w-px px-1">
                  <span className="flex justify-end gap-1 whitespace-nowrap *:text-[11px] *:leading-[14px]">
                    {checks.map((reason) => (
                      <span key={reason} className={cn('rounded-sm px-1 font-semibold', mark)}>
                        <span className="@max-[430px]:hidden">check: {reasonNames[reason]}</span>
                        <span className="hidden @max-[430px]:inline" title={reasonNames[reason]}>
                          check
                        </span>
                      </span>
                    ))}
                  </span>
                </td>
              )}
            </tr>
            {marks === 'inline' && checks.length > 0 && (
              <tr className={cn('border-b border-edge', index === selected && 'bg-tint/50')}>
                <td colSpan={5} className="px-1 pb-1.5 text-xs leading-tight text-caution">
                  <b className={cn('mr-1.5 rounded-sm px-1 text-[11px]', mark)}>check this</b>
                  {row.why}
                </td>
              </tr>
            )}
            </Fragment>
          )
        })}
        {reading && (
          <tr className="h-10 border-b border-edge text-muted">
            <td colSpan={7} className="px-1">
              <span className="flex items-center gap-2">
                <Spinner /> The reader is still reading…
              </span>
            </td>
          </tr>
        )}
      </tbody>
      {foot}
    </table>
  )
}

interface PhotoProps {
  /** The row whose printed line is marked and kept in view. */
  row?: FakeRow
  /** Rows marked as read so far, while a scan runs. */
  read?: FakeRow[]
  zoom?: number
  /** Only the first photo, as when each file is its own receipt. */
  only?: 0 | 1
  className?: string
}

/** The photos of one long receipt under each other, in a box that scrolls both ways. */
export function Photo({ row, read = [], zoom = 1, only, className }: PhotoProps) {
  const bandRef = useRef<HTMLSpanElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const follow = () => bandRef.current?.scrollIntoView({ block: 'center', inline: 'nearest' })
    follow()
    // Also when the box gets its size late, as on a phone, where the pane starts hidden.
    const watcher = new ResizeObserver(follow)
    watcher.observe(boxRef.current!)
    return () => watcher.disconnect()
  }, [row, zoom])
  const shown = photos.filter((_, index) => only === undefined || only === index)
  return (
    <div ref={boxRef} className={cn('overflow-auto bg-sunk', className)}>
      <div className="grid gap-1 p-2" style={{ width: `${zoom * 100}%` }}>
        {shown.map((photo, at) => {
          const index = only ?? at
          return (
            <div
              key={photo.src}
              className="relative overflow-hidden rounded-sm shadow"
              style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
            >
              <img
                src={photo.src}
                alt={`Photo ${index + 1} of the receipt`}
                className="block w-full [[data-theme=dark]_&]:brightness-85"
              />
              {shown.length > 1 && (
                <span className="absolute top-1 right-1 rounded-sm bg-black/60 px-1 text-[11px] text-[#fff]">
                  {index + 1} of {photos.length}
                </span>
              )}
              {read
                .filter((line) => line.photo === index)
                .map((line) => (
                  <span
                    key={line.id}
                    className="absolute inset-x-0 border-l-4 border-(--color-success) bg-(--color-success)/15"
                    style={band(line, photo.height)}
                  />
                ))}
              {row?.photo === index && (
                <span
                  ref={bandRef}
                  className="absolute inset-x-0 border-y-2 border-(--color-action) bg-(--color-attention)/30"
                  style={band(row, photo.height)}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const band = (row: FakeRow, height: number) => ({
  top: `${(row.y[0] / height) * 100}%`,
  height: `${((row.y[1] - row.y[0]) / height) * 100}%`,
})

/** Only the printed line of a row, cut out of its photo and as wide as its box. */
export function Lens({ row, className }: { row: FakeRow; className?: string }) {
  const photo = photos[row.photo]!
  const [from, to] = [row.y[0] - 4, row.y[1] + 4]
  // The paper has nothing right of its amounts.
  const wide = photo.width - 150
  return (
    <div className={cn('overflow-hidden rounded-sm border border-edge bg-[#fff]', className)}>
      <div className="relative overflow-hidden" style={{ aspectRatio: `${wide} / ${to - from}` }}>
        <img
          src={photo.src}
          alt={`The printed line: ${row.printed}`}
          className="absolute top-0 left-0 max-w-none origin-top-left [[data-theme=dark]_&]:brightness-85"
          style={{
            width: `${(photo.width / wide) * 100}%`,
            transform: `translate(${(-30 / photo.width) * 100}%, ${(-from / photo.fullHeight) * 100}%)`,
          }}
        />
      </div>
    </div>
  )
}

export function ZoomButtons({ zoom, onZoom }: { zoom: number; onZoom: (zoom: number) => void }) {
  const small = 'grid size-11 place-items-center rounded-ui border border-field bg-surface hover:bg-tint lg:size-7'
  return (
    <span className="flex items-center gap-1">
      <button type="button" aria-label="Zoom out" className={small} onClick={() => onZoom(Math.max(1, zoom - 0.5))}>
        <Minus size={14} aria-hidden />
      </button>
      <span className="w-9 text-center text-xs text-muted tabular-nums">{zoom * 100}%</span>
      <button type="button" aria-label="Zoom in" className={small} onClick={() => onZoom(Math.min(3, zoom + 0.5))}>
        <Plus size={14} aria-hidden />
      </button>
    </span>
  )
}

interface FieldProps {
  label: string
  value: ReactNode
  className?: string
  right?: boolean
}

/** Looks like a field of the slip of an open receipt. */
export function Field({ label, value, className, right }: FieldProps) {
  return (
    <label className={cn('grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-[13px] text-muted', className)}>
      <span>{label}</span>
      <span
        tabIndex={0}
        className={cn(
          'block min-h-6.5 truncate rounded-ui border border-field bg-surface px-2 py-0.5 text-ink',
          right && 'text-right tabular-nums',
        )}
      >
        {value}
      </span>
    </label>
  )
}

export function ShopValue({ isNew }: { isNew: boolean }) {
  return isNew ? (
    <b>
      <span className="font-normal text-muted">Create </span>“{receipt.shop}”
    </b>
  ) : (
    <b>{receipt.shop}</b>
  )
}

/** The printed total: with a discount on the whole receipt the rows add up to more. */
export const printedTotal = (discounted: boolean) => (discounted ? receipt.printedTotal : receipt.lines)

/** The sum of the rows, and whether it agrees with the printed total. */
export function TotalLine({ discounted }: { discounted: boolean }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 text-[13px] whitespace-nowrap text-muted tabular-nums">
      12 lines, paid <b className="text-ink">{receipt.lines}</b>
      {discounted ? <b className="text-danger">5.00 too much</b> : <b className="text-good">matches</b>}
    </span>
  )
}

/** What a variant keeps of a faked scan. */
export function useScan(state: string) {
  const [selected, setSelected] = useState(7)
  const [discarding, setDiscarding] = useState(state === 'discard')
  const [accepted, setAccepted] = useState(false)
  const isProposal = ['proposal', 'warnings', 'queue', 'discard'].includes(state)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isProposal && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        setAccepted(true)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [isProposal])
  return {
    selected,
    setSelected,
    row: fakeRows[selected]!,
    discarding,
    setDiscarding,
    accepted,
    accept: () => setAccepted(true),
    isProposal,
    warned: state === 'warnings',
    queued: state === 'queue',
  }
}

export const acceptedText =
  'PROTOTYPE: accepted. The app would save the receipt and its 12 rows in one write, leave it open like a typed one, and show the next proposal.'

export function Actions({ onAccept, onDiscard }: { onAccept: () => void; onDiscard: () => void }) {
  return (
    <span className="flex flex-wrap items-center justify-end gap-2">
      <Button onClick={onDiscard}>Discard the scan</Button>
      <Button primary onClick={onAccept}>
        Accept <Kbd shortcut="mod+enter" />
      </Button>
    </span>
  )
}

export function DiscardDialog({ onClose }: { onClose: () => void }) {
  const discardRef = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      initialFocus={discardRef}
      title="Discard this scan?"
      description="The proposed receipt and its 12 rows go. Nothing of it was saved. A name you created by hand in a cell stays."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Keep it</Button>
          <Button ref={discardRef} primary onClick={onClose}>
            Discard
          </Button>
        </>
      }
    />
  )
}

/** The chosen files and the one choice, before anything is sent. */
export function FileChoice({ long, onLong }: { long: boolean; onLong: (long: boolean) => void }) {
  return (
    <div className="grid gap-2">
      <ul className="grid gap-1">
        {fakeFiles.map(({ name, size }, index) => (
          <li key={name} className="flex items-center gap-2 rounded-ui border border-edge bg-surface px-2 py-1.5">
            <span className="w-16 shrink-0 text-xs text-muted">
              {long ? `Photo ${index + 1}` : `Receipt ${index + 1}`}
            </span>
            <b className="min-w-0 flex-1 truncate">{name}</b>
            <span className="text-xs text-muted tabular-nums">{size}</span>
          </li>
        ))}
      </ul>
      <label className="flex min-h-11 items-center gap-2 lg:min-h-8">
        <input
          type="checkbox"
          className="size-4 accent-(--color-action)"
          checked={long}
          onChange={(event) => onLong(event.target.checked)}
        />
        These are one long receipt
      </label>
      <p className="text-xs text-muted">
        {long
          ? 'One receipt in 3 photos, sent as one request, top to bottom in this order.'
          : '3 receipts, one request each. They are read side by side and shown one at a time.'}
      </p>
    </div>
  )
}

/** What a failed scan says, and where to go from it. */
export function FailText({ kind }: { kind: 'failed' | 'nokey' }) {
  return (
    <>
      <b className="text-danger">{kind === 'nokey' ? 'Not scanned' : 'The scan failed'}</b>
      <span>
        {failures[kind]}{' '}
        {kind === 'nokey' ? (
          <>
            Set one in{' '}
            <Link to="/settings" className="text-anchor underline">
              Settings, Receipt scanning
            </Link>
            . The receipt can be typed by hand meanwhile.
          </>
        ) : (
          'Nothing was kept. The receipt can be scanned again or typed by hand.'
        )}
      </span>
    </>
  )
}
