import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { Pane } from '@/shared/panes/pane'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { stopScanKey } from '../logic/scan-keys'
import { focusEntered, stopScanId } from '../utils/grid-selection'
import { stopScan } from '../utils/run-scan'
import { Elapsed } from './elapsed'

interface ReadingPaneProps {
  id: string
  /** Missing while it waits. */
  startedAt?: number
  /** False while the details of a transaction show in its place. */
  adding: boolean
}

/** In the place of the add pane while receipts are read, as the proposal is after it. */
export function ReadingPane({ id, startedAt, adding }: ReadingPaneProps) {
  const stopRef = useButtonCommand<HTMLButtonElement>(stopScanKey, adding)
  return (
    <Pane
      number={2}
      name="add"
      usable={adding}
      start={focusEntered}
      className="grid h-full lg:grid-rows-[minmax(0,1fr)_auto]"
    >
      {/* Below the desktop width the photo is here. */}
      <p className="m-2 hidden place-content-center rounded-ui border-2 border-dashed border-(--color-warning-border) p-4 text-center text-muted lg:grid">
        The rows show here once the whole receipt is read.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-edge bg-surface px-3 py-2.5">
        <span className="flex items-center gap-2 text-[13px]">
          <Spinner />
          <span role="status">Reading the receipt</span>
          {startedAt !== undefined && <Elapsed key={startedAt} since={startedAt} />}
        </span>
        <Button ref={stopRef} id={stopScanId} onClick={() => stopScan(id)}>
          Stop <KeyPill command={stopScanKey.id} />
        </Button>
      </div>
    </Pane>
  )
}
