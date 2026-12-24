import { Archive, ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'

interface WalletActionBarProps {
  canMoveUp?: boolean
  canMoveDown?: boolean
  onMove?: (direction: 'up' | 'down') => void
  onArchive?: () => void
  onDelete?: () => void
}

export function WalletActionBar({
  canMoveUp,
  canMoveDown,
  onMove,
  onArchive,
  onDelete,
}: WalletActionBarProps) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-edge pt-5">
      <Button disabled={!canMoveUp} onClick={() => onMove?.('up')}>
        <ArrowUp size={14} aria-hidden /> Move up
      </Button>
      <Button disabled={!canMoveDown} onClick={() => onMove?.('down')}>
        <ArrowDown size={14} aria-hidden /> Move down
      </Button>
      <Button onClick={onArchive}>
        <Archive size={14} aria-hidden /> Archive <KeyPill command="archive-wallet" />
      </Button>
      <Button onClick={onDelete}>
        <Trash2 size={14} aria-hidden /> Delete <KeyPill command="delete-wallet" />
      </Button>
    </div>
  )
}
