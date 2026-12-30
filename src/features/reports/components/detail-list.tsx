import { useId, type ReactNode } from 'react'

interface DetailListProps {
  title: string
  /** How many rows there are, where that says something. */
  count?: number
  children: ReactNode
}

/** A list in the pane of a category under its small heading. */
export function DetailList({ title, count, children }: DetailListProps) {
  const id = useId()
  return (
    <section className="min-w-0">
      <h3 className="mb-0.5 text-xs font-semibold tracking-wide text-muted uppercase">
        <span id={id}>{title}</span>
        {count !== undefined && ` · ${count}`}
      </h3>
      <ul aria-labelledby={id} className="-mx-1.5">
        {children}
      </ul>
    </section>
  )
}
