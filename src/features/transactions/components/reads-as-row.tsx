import { cn } from '@/shared/lib/cn'
import type { ReadsAsField } from '../logic/reads-as-rows'

export function ReadsAsRow({ field, value, source, muted, warn }: ReadsAsField) {
  return (
    <div className="flex items-baseline gap-2 py-0.5">
      <dt className="w-20 shrink-0 text-muted">{field}</dt>
      <dd className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
        <span className={cn('truncate', muted && 'text-muted', warn && 'text-caution')}>
          {value}
        </span>
        <span
          className={cn(
            'shrink-0 text-xs',
            source === 'receipt' ? 'text-anchor' : 'text-muted',
            source === 'new' && 'text-caution',
          )}
        >
          {source}
        </span>
      </dd>
    </div>
  )
}
