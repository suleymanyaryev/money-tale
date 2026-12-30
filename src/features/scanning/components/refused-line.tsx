import type { ReactNode } from 'react'

interface RefusedLineProps {
  /** For the `aria-describedby` of the field. */
  id: string
  children: ReactNode
}

/** Why what is typed in a field is not saved. It comes while the user types, so it is no alert. */
export function RefusedLine({ id, children }: RefusedLineProps) {
  return (
    <p id={id} role="status" className="text-sm text-danger">
      {children}
    </p>
  )
}
