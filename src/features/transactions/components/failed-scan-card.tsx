import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { useReadyEndpoint } from '../hooks/use-ready-endpoint'
import { useTakeFocus } from '../hooks/use-take-focus'
import { scanAgainKey } from '../logic/scan-keys'
import { receiptName } from '../logic/photo-files'
import type { Top } from '../logic/top'
import { useScanQueue, type FailedScan } from '../stores/scan-queue'
import { removeFailedScan, scanAgain } from '../utils/run-scan'

const scanAgainId = 'scan-again'

interface FailedScanCardProps {
  scan: FailedScan
  /** The date and the wallet of the add pane. */
  top: Top
  className?: string
}

/** Over the top row or the slip, so the receipt can be typed by hand under it. */
export function FailedScanCard({ scan, top, className }: FailedScanCardProps) {
  const isOneOfSeveral = useScanQueue(({ queue }) => queue.length > 1)
  const withEndpoint = useReadyEndpoint()
  const againRef = useButtonCommand<HTMLButtonElement>(scanAgainKey, withEndpoint !== undefined)
  useTakeFocus('failed-scan', scanAgainId)
  return (
    <section
      aria-label="Failed scan"
      className={cn(
        'mx-5 mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-danger-edge bg-surface p-4',
        className,
      )}
    >
      <p role="alert" className="min-w-60 flex-1 wrap-anywhere">
        <b className="block text-danger">
          {isOneOfSeveral ? `The scan of ${receiptName(scan.files)} failed` : 'The scan failed'}
        </b>
        {scan.reason}{' '}
        <span className="text-muted">The receipt can be scanned again or typed by hand.</span>
      </p>
      <span className="flex flex-wrap gap-2">
        <Button
          ref={againRef}
          id={scanAgainId}
          busy={!withEndpoint}
          onClick={() => withEndpoint!(() => void scanAgain(scan, top))}
        >
          Scan again <KeyPill command={scanAgainKey.id} />
        </Button>
        <Button onClick={() => removeFailedScan(scan.id)}>Remove</Button>
      </span>
    </section>
  )
}
