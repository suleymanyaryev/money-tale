import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function OptionContent({ children, detail }: { children: ReactNode; detail?: string }) {
  return (
    <>
      <span className="truncate">{children}</span>
      {detail && <span className="ml-auto shrink-0 pl-1 text-muted tabular-nums"> {detail}</span>}
      <Check
        size={14}
        strokeWidth={3}
        aria-hidden
        className={cn(
          'invisible shrink-0 text-anchor group-data-selected:visible',
          !detail && 'ml-auto',
        )}
      />
    </>
  )
}
