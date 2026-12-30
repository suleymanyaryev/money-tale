import { shortcutLabel } from '@/shared/commands/shortcut'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { ProposalWarnings } from '../logic/proposal-warnings'
import { ProposalFoot } from './proposal-foot'

interface NoRowsProps {
  onReceipt: boolean
  /** Of the proposal that has no rows. */
  proposed: Pick<ProposalWarnings, 'discount' | 'unplaced'> | undefined
}

/** In the place of the grid. */
export function NoRows({ onReceipt, proposed }: NoRowsProps) {
  if (proposed) {
    return (
      <ScrollArea contentClassName="px-3">
        <Words title="No rows in this proposal">
          {`${shortcutLabel('alt+r')} adds an empty row.`}
        </Words>
        <ProposalFoot {...proposed} />
      </ScrollArea>
    )
  }
  return (
    <Words title={onReceipt ? 'No lines on this receipt yet' : 'Nothing entered yet'}>
      Each line is saved when you press Enter, shows here, and lands in its day on the left.
    </Words>
  )
}

const Words = ({ title, children }: { title: string; children: string }) => (
  <div className="grid content-center justify-items-center gap-1 py-10 text-center text-muted">
    <b className="text-ink">{title}</b>
    <span>{children}</span>
  </div>
)
