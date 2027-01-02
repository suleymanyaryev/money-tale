import { ScanLine } from 'lucide-react'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { useCanScan } from '../hooks/use-ready-endpoint'

/** Shows only once scanning is set up. The command knows the date and the wallet of the scan. */
export function ScanButton() {
  const canScan = useCanScan()
  const scan = useCommandStore(({ groups }) =>
    usableCommands(groups).find(({ id }) => id === 'scan-receipt'),
  )
  return (
    canScan &&
    scan && (
      <Button onClick={scan.run}>
        <ScanLine size={14} aria-hidden /> Scan
        <KeyPill command="scan-receipt" place="leftCorner" />
      </Button>
    )
  )
}
