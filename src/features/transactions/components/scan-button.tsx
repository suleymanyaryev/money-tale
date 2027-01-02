import { ScanLine } from 'lucide-react'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { useCanScan } from '../hooks/use-ready-endpoint'

/**
 * The second half of "Add". Shows only once scanning is set up. The command knows the date and the
 * wallet of the scan.
 */
export function ScanButton() {
  const canScan = useCanScan()
  const scan = useCommandStore(({ groups }) =>
    usableCommands(groups).find(({ id }) => id === 'scan-receipt'),
  )
  return (
    canScan &&
    scan && (
      <Button
        primary
        aria-label="Scan a receipt"
        className="min-w-11 justify-center border-l-on-accent px-2 lg:min-w-8"
        onClick={scan.run}
      >
        <ScanLine size={14} aria-hidden />
        {/* Its right corner is under the number of the pane, and its left one is Add's. */}
        <KeyPill command="scan-receipt" place="top" />
      </Button>
    )
  )
}
