import { countText } from '@/shared/lib/count-text'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { discardScan } from '../utils/accept-or-discard'

interface DiscardDialogProps {
  rowCount: number
  onClose: () => void
}

export function DiscardDialog({ rowCount, onClose }: DiscardDialogProps) {
  const rows = `${countText(rowCount)} ${rowCount === 1 ? 'row' : 'rows'}`
  return (
    <Dialog
      title="Discard this scan?"
      description={`The proposed receipt and its ${rows} go. Nothing of it was saved. A name you created by hand stays.`}
      onClose={onClose}
      footer={
        <>
          {/* First, so it has the keyboard: a slip of Enter loses nothing. */}
          <Button onClick={onClose}>Keep it</Button>
          <Button primary onClick={() => void discardScan()}>
            Discard
          </Button>
        </>
      }
    />
  )
}
