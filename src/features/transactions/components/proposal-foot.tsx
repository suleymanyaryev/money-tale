import type { ReactNode } from 'react'
import type { ProposalWarnings } from '../logic/proposal-warnings'

/** What was printed and is in no row, under the rows of a proposal. */
export function ProposalFoot({
  discount,
  unplaced,
}: Pick<ProposalWarnings, 'discount' | 'unplaced'>) {
  if (discount === undefined && unplaced.length === 0) {
    return null
  }
  return (
    <div
      role="note"
      aria-label="Not in any row"
      // Below the desktop width the table is wider than the pane, whose width this keeps: the pane
      // less the frame and the padding around it.
      className="sticky left-3 w-[calc(100cqw-2.75rem)] text-left text-[13px] lg:static lg:w-auto"
    >
      {discount !== undefined && (
        <FootRow title="Discount on the whole receipt" printed={discount}>
          <span className="text-muted">
            After accepting, type it into Discount on the receipt to spread it.
          </span>
        </FootRow>
      )}
      {unplaced.map((line, at) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- Two printed lines may be the same, and their order never changes.
        <FootRow key={at} title="Not placed in any row" printed={line} />
      ))}
    </div>
  )
}

interface FootRowProps {
  title: string
  printed: string
  children?: ReactNode
}

const FootRow = ({ title, printed, children }: FootRowProps) => (
  <p className="flex flex-wrap items-baseline gap-x-2 border-b border-edge bg-caution-soft px-1 py-1.5">
    <b>{title}</b>
    <span className="min-w-0 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{printed}</span>
    {children}
  </p>
)
