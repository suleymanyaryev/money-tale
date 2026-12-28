import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface FieldErrorProps {
  id?: string
  /** For where it stands, not for how it looks. */
  className?: string
  children: ReactNode
}

/** Why something was refused after a submit. A screen reader says it at once. */
export function FieldError({ id, className, children }: FieldErrorProps) {
  return (
    <p id={id} role="alert" className={cn('text-sm text-danger', className)}>
      {children}
    </p>
  )
}
