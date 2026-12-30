import type { KeyboardEventHandler } from 'react'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { Top } from '../logic/top'
import type { FailedScan, Scan } from '../stores/scan-queue'
import { FailedScanInRail } from './failed-scan-in-rail'
import { RailPicture } from './rail-picture'

interface ScanRailProps {
  queue: Scan[]
  /** The one whose photo shows. */
  shownId: string
  /** Of the add pane, for a receipt that is scanned again. Undefined without an active wallet. */
  top: Top | undefined
  onKeyDown: KeyboardEventHandler<HTMLElement>
  /** The button that had the keyboard is about to go. */
  onLeave: () => void
}

/** The receipts of the queue as small pictures, over the photo of one of them. */
export function ScanRail({ queue, shownId, top, onKeyDown, onLeave }: ScanRailProps) {
  const failed = queue.filter((scan): scan is FailedScan => scan.state === 'failed')
  return (
    <ScrollArea
      role="region"
      aria-label="Scanned receipts"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="max-h-[min(18rem,40dvh)] border-b border-edge bg-surface"
      contentClassName="grid gap-1.5 px-2 py-1.5"
    >
      <ul className="flex flex-wrap gap-2">
        {queue.map((scan) => (
          <RailPicture key={scan.id} scan={scan} isShown={scan.id === shownId} />
        ))}
      </ul>
      {failed.length > 0 && (
        <ul aria-label="Failed scans" className="grid gap-1.5">
          {failed.map((scan) => (
            <FailedScanInRail key={scan.id} scan={scan} top={top} onLeave={onLeave} />
          ))}
        </ul>
      )}
    </ScrollArea>
  )
}
