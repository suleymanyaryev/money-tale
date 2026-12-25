import type { KeyboardEvent, ReactNode } from 'react'
import { Kbd } from '@/shared/ui/kbd'

interface DetailsFrameProps {
  title: string
  about: string
  amount: ReactNode
  /** The rows of the table of fields. */
  children: ReactNode
  onKeyDown: (event: KeyboardEvent) => void
  action?: ReactNode
  /** Missing when no line can be typed for it. */
  quickLine: string | undefined
}

export function DetailsFrame({
  title,
  about,
  amount,
  children,
  onKeyDown,
  action,
  quickLine,
}: DetailsFrameProps) {
  return (
    <div>
      <div className="flex items-baseline gap-3 border-b border-edge pb-2">
        <h2 className="text-base font-bold">{title}</h2>
        <span className="text-sm text-muted">{about}</span>
        <span className="ml-auto text-right text-xl font-bold tabular-nums">{amount}</span>
      </div>

      <table
        role="grid"
        aria-label="Fields"
        onKeyDown={onKeyDown}
        className="mt-3 w-full max-w-[720px] table-fixed text-left text-[13px]"
      >
        <thead>
          <tr className="border-b border-field text-[11px] font-semibold tracking-wide text-muted uppercase">
            <th scope="col" className="w-32 px-2 py-1">
              Field
            </th>
            <th scope="col" className="px-2 py-1">
              Value
            </th>
            <th scope="col" className="w-52 px-2 py-1 max-sm:hidden">
              Stored as
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>

      {action}

      {quickLine !== undefined && (
        <div className="mt-4 max-w-[720px]">
          <p className="mb-1 text-xs text-muted">As a quick line</p>
          <code className="block rounded-ui border border-edge bg-sunk px-3 py-2 font-mono text-[13px] break-words">
            {quickLine}
          </code>
        </div>
      )}

      <p className="mt-4 text-xs text-muted">
        <Kbd shortcut="j" /> <Kbd shortcut="k" /> field · Enter edits · Tab keeps and goes on ·{' '}
        <Kbd shortcut="h" /> list ·{' '}
        {/* In muted text a key cap longer than one letter is too faint to read. */}
        <span className="text-ink">
          <Kbd shortcut="prefix x" />
        </span>{' '}
        delete
      </p>
    </div>
  )
}
