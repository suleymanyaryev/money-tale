import type { ReactNode, RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import type { DetailField } from '../logic/details'
import type { TransferField } from '../logic/transfer-details'
import { useDetails } from '../stores/details'

interface FieldRowProps {
  field: DetailField | TransferField
  title: string
  /** The field the keys go to. */
  current: boolean
  /** What was typed and not kept, which stands in place of the value. */
  rejection: { text: string; reason: string } | undefined
  /** For the current field, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
  /** While the field is edited, in place of its value. */
  editor: ReactNode
  storedAs: string
  children: ReactNode
}

export function FieldRow({
  field,
  title,
  current,
  rejection,
  focusRef,
  editor,
  storedAs,
  children,
}: FieldRowProps) {
  const value = rejection ? (
    <span className="block py-1 wrap-anywhere">
      {rejection.text} · {rejection.reason}
    </span>
  ) : (
    children
  )
  return (
    <tr className={cn('h-8 border-b border-edge', current && 'bg-tint')}>
      <th scope="row" className="px-2 font-normal text-muted">
        {title}
      </th>
      <td
        ref={current && !editor ? focusRef : undefined}
        role="gridcell"
        tabIndex={current ? 0 : -1}
        aria-selected={current}
        aria-invalid={rejection ? true : undefined}
        onClick={() => useDetails.setState({ field })}
        onFocus={() => !current && useDetails.setState({ field })}
        className={cn(
          'border-x border-edge px-2 outline-none',
          current && !editor && 'ring-2 ring-accent ring-inset',
          rejection && 'bg-danger-soft text-danger',
        )}
      >
        {editor || value}
      </td>
      <td role="gridcell" className="truncate px-2 font-mono text-[11px] text-muted max-sm:hidden">
        {rejection ? 'not kept' : storedAs}
      </td>
    </tr>
  )
}
