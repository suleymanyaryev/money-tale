import { cn } from '@/shared/lib/cn'
import type { ReadsAsField } from '../logic/reads-as-rows'

export function ReadsAsCell({ field, value, source, muted, warn }: ReadsAsField) {
  // Every source of what was typed starts with "typed", so any other one is the app's own doing.
  const filledIn = source !== '' && !source.startsWith('typed')
  return (
    <div className="flex min-w-0 items-baseline gap-1.5" title={source || undefined}>
      {/* A longer label takes its room, as a cut "Money out to Wife" loses which way the money went. */}
      <dt className="max-w-28 min-w-14 shrink-0 truncate text-[11px] text-muted">{field}</dt>
      <dd
        className={cn(
          'truncate',
          filledIn && 'text-anchor',
          muted && 'text-muted',
          warn && 'text-caution',
          source === 'new' && 'font-semibold text-caution',
        )}
      >
        {value}
      </dd>
    </div>
  )
}
