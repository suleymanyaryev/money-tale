import { useState } from 'react'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { countText } from '@/shared/lib/count-text'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useDesktop } from '@/shared/ui/use-desktop'
import { acceptKey, discardKey } from '../logic/scan-keys'
import { useList } from '../stores/list'
import { acceptScan } from '../utils/accept-or-discard'
import { DiscardDialog } from './discard-dialog'

interface ProposalBarProps {
  rowCount: number
  /** How many rows are marked. */
  toCheck: number
  /** False while something else shows in the place of the add pane. */
  adding: boolean
}

/** Under the rows of a proposal. */
export function ProposalBar({ rowCount, toCheck, adding }: ProposalBarProps) {
  const isDesktop = useDesktop()
  // On a phone the list may be in the place of the pane.
  const paneOpen = useList((state) => state.paneOpen)
  const isShown = adding && (isDesktop || paneOpen)
  const acceptRef = useButtonCommand<HTMLButtonElement>(acceptKey, isShown)
  const discardRef = useButtonCommand<HTMLButtonElement>(discardKey, isShown)
  const [discarding, setDiscarding] = useState(false)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge bg-surface px-3 py-2">
      <p className="text-[13px] text-muted">
        Proposal, nothing saved yet
        {toCheck > 0 && (
          <span>
            {' · '}
            {countText(toCheck)} {toCheck === 1 ? 'row' : 'rows'} to check
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button ref={discardRef} onClick={() => setDiscarding(true)}>
          Discard the scan
        </Button>
        <Button
          ref={acceptRef}
          primary
          onClick={() => void acceptScan()}
          // On the accent colour a dimmed key is too faint to read.
          className="[&_kbd]:opacity-100"
        >
          Accept <Kbd shortcut="mod+enter" />
        </Button>
      </div>
      {discarding && <DiscardDialog rowCount={rowCount} onClose={() => setDiscarding(false)} />}
    </div>
  )
}
