import { Button } from '@/shared/ui/button'
import { useReadyEndpoint } from '../hooks/use-ready-endpoint'
import { receiptName } from '../logic/photo-files'
import type { Top } from '../logic/top'
import type { FailedScan } from '../stores/scan-queue'
import { scanAgain } from '../utils/run-scan'
import { removeScan } from '../utils/scan-queue'

interface FailedScanInRailProps {
  scan: FailedScan
  top: Top | undefined
  onLeave: () => void
}

/** What failed in the queue, while the others go on. */
export function FailedScanInRail({ scan, top, onLeave }: FailedScanInRailProps) {
  const withEndpoint = useReadyEndpoint()
  const name = receiptName(scan.files)
  return (
    <li className="flex flex-wrap items-center gap-2 text-xs">
      <span className="min-w-40 flex-1 wrap-anywhere">
        <b className="text-danger">{name}:</b> {scan.reason}
      </span>
      <span className="flex gap-2">
        <Button
          aria-label={`Scan again: ${name}`}
          busy={!withEndpoint || !top}
          onClick={() =>
            withEndpoint!(() => {
              onLeave()
              void scanAgain(scan, top!)
            })
          }
        >
          Scan again
        </Button>
        <Button
          aria-label={`Remove: ${name}`}
          onClick={() => {
            onLeave()
            removeScan(scan.id)
          }}
        >
          Remove
        </Button>
      </span>
    </li>
  )
}
