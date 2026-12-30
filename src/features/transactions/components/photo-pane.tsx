import { Minus, Plus } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { matchesShortcut, type PaneKey } from '@/shared/commands/shortcut'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { Button } from '@/shared/ui/button'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { zoomInKey, zoomOutKey } from '../logic/scan-keys'
import type { Top } from '../logic/top'
import { useScanQueue } from '../stores/scan-queue'
import { ReceiptPhoto } from './receipt-photo'
import { ScanRail } from './scan-rail'

/** The way each key scrolls. J and K are those of the list. */
const ways: [key: PaneKey, x: number, y: number][] = [
  ['arrowdown', 0, 1],
  ['j', 0, 1],
  ['arrowup', 0, -1],
  ['k', 0, -1],
  ['arrowright', 1, 0],
  ['arrowleft', -1, 0],
]
const pixels = 60

/** Not left to the browser, as WebKit did not scroll the box by the arrows in a test. */
function scrollByKey(event: KeyboardEvent<HTMLElement>) {
  const way = ways.find(([key]) => matchesShortcut(event, key))
  if (!way) {
    return
  }
  const [, x, y] = way
  event.preventDefault()
  event.currentTarget.scrollBy(x * pixels, y * pixels)
}

const [smallest, step, largest] = [100, 50, 300]

interface PhotoPaneProps {
  /** Another one starts at the top and unzoomed. */
  receiptId: string
  /** The photos of one receipt. */
  files: File[]
  /** Of the add pane, for a receipt that is scanned again. Undefined without an active wallet. */
  top: Top | undefined
  /** False while its tab is closed, or something else shows in its place. */
  usable?: boolean
  /** Shows its tab. */
  open?: () => void
  className?: string
}

/** The photo that is being read or was read. At the desktop width it is in the place of the list. */
export function PhotoPane({
  receiptId,
  files,
  top,
  usable = true,
  open,
  className,
}: PhotoPaneProps) {
  // The pane stays for the next receipt, so that the keyboard stays in it.
  const [zoomed, setZoomed] = useState({ receiptId, zoom: smallest })
  const zoom = zoomed.receiptId === receiptId ? zoomed.zoom : smallest
  const queue = useScanQueue((state) => state.queue)
  const boxRef = useRef<HTMLDivElement>(null)
  /** What stood in the middle of the box before the zoom, as a share of the photos. */
  const middleRef = useRef<{ x: number; y: number }>(undefined)
  const canZoomIn = zoom < largest
  const canZoomOut = zoom > smallest
  const zoomInRef = useButtonCommand<HTMLButtonElement>(zoomInKey, usable && canZoomIn)
  const zoomOutRef = useButtonCommand<HTMLButtonElement>(zoomOutKey, usable && canZoomOut)

  function zoomTo(next: number) {
    const box = boxRef.current!
    middleRef.current = {
      x: (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth,
      y: (box.scrollTop + box.clientHeight / 2) / box.scrollHeight,
    }
    setZoomed({ receiptId, zoom: next })
  }
  useLayoutEffect(() => {
    middleRef.current = undefined
    boxRef.current!.scrollTo(0, 0)
  }, [receiptId])
  useLayoutEffect(() => {
    if (!middleRef.current) {
      return
    }
    const box = boxRef.current!
    box.scrollLeft = middleRef.current.x * box.scrollWidth - box.clientWidth / 2
    box.scrollTop = middleRef.current.y * box.scrollHeight - box.clientHeight / 2
  }, [zoom])

  return (
    <Pane
      number={1}
      name="photo"
      usable={usable}
      start={() => boxRef.current!.focus()}
      open={open}
      className={cn(
        'grid min-h-0 bg-sunk',
        queue.length > 1 ? 'grid-rows-[auto_auto_minmax(0,1fr)]' : 'grid-rows-[auto_minmax(0,1fr)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-edge bg-surface px-3 py-1.5 text-[13px]">
        <p>
          <b>Receipt photo</b>
          {files.length > 1 && <span className="text-muted"> · {files.length} files</span>}
        </p>
        <span className="flex items-center gap-1">
          <Button
            ref={zoomOutRef}
            aria-label="Zoom out"
            busy={!canZoomOut}
            onClick={() => zoomTo(zoom - step)}
          >
            <Minus size={14} aria-hidden />
            <KeyPill command={zoomOutKey.id} />
          </Button>
          <output aria-label="Zoom" className="w-10 text-center text-xs text-muted tabular-nums">
            {zoom}%
          </output>
          <Button
            ref={zoomInRef}
            aria-label="Zoom in"
            busy={!canZoomIn}
            onClick={() => zoomTo(zoom + step)}
          >
            <Plus size={14} aria-hidden />
            <KeyPill command={zoomInKey.id} place="leftCorner" />
          </Button>
        </span>
      </div>
      {queue.length > 1 && (
        <ScanRail
          queue={queue}
          shownId={receiptId}
          top={top}
          onKeyDown={scrollByKey}
          onLeave={() => boxRef.current!.focus()}
        />
      )}
      <ScrollArea
        ref={boxRef}
        role="region"
        aria-label="Receipt photo"
        tabIndex={0}
        onKeyDown={scrollByKey}
      >
        <ol className="grid gap-1 p-2" style={{ width: `${zoom}%` }}>
          {files.map((file, index) => (
            <ReceiptPhoto
              // eslint-disable-next-line @eslint-react/no-array-index-key -- The photos of a receipt never change places, and two files may have one name.
              key={`${receiptId} ${index}`}
              file={file}
              number={index + 1}
              count={files.length}
            />
          ))}
        </ol>
      </ScrollArea>
    </Pane>
  )
}
