import { Archive, ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useId } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { whyNotDelete, type WalletUses } from '../logic/wallet-uses'

interface WalletActionBarProps {
  canMoveUp?: boolean
  canMoveDown?: boolean
  /** Undefined until the database has answered. */
  uses?: WalletUses
  onMove?: (direction: 'up' | 'down') => void
  onArchive?: () => void
  onDelete?: () => void
}

export function WalletActionBar({
  canMoveUp,
  canMoveDown,
  uses,
  onMove,
  onArchive,
  onDelete,
}: WalletActionBarProps) {
  const keptBecause = uses && whyNotDelete(uses)
  const reasonId = useId()

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button disabled={!canMoveUp} onClick={() => onMove?.('up')}>
          <ArrowUp size={14} aria-hidden /> Move up
        </Button>
        <Button disabled={!canMoveDown} onClick={() => onMove?.('down')}>
          <ArrowDown size={14} aria-hidden /> Move down
        </Button>
        <Button onClick={onArchive}>
          <Archive size={14} aria-hidden /> Archive <KeyPill command="archive-wallet" />
        </Button>
        <Button
          disabled={!uses || keptBecause !== undefined}
          aria-describedby={keptBecause && reasonId}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden /> Delete{' '}
          <KeyPill command="delete-wallet" keptWhileUnusable />
        </Button>
      </div>
      {keptBecause && (
        <p id={reasonId} className="text-sm text-muted">
          {keptBecause}
        </p>
      )}
    </div>
  )
}
