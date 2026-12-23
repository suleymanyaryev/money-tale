import type { ReactNode } from 'react'

interface FormRowProps {
  title: string
  /** Why a value was refused. */
  reason?: string
  reasonId?: string
  children: ReactNode
}

export function FormRow({ title, reason, reasonId, children }: FormRowProps) {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-2 gap-y-1 sm:grid-cols-[96px_minmax(0,1fr)]">
      <span className="text-muted">{title}</span>
      {children}
      {reason && (
        <p id={reasonId} role="status" className="col-start-2 text-xs font-semibold text-danger">
          {reason}
        </p>
      )}
    </div>
  )
}
