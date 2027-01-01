import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface SettingRowProps {
  name: ReactNode
  /** The one button of the row, at its far right. */
  action?: ReactNode
  /** The value. Without one the name takes its room, so a value that is still read is `''`. */
  children?: ReactNode
}

/** One row of a `SettingGroup`: name, value, button. In a narrow card the name stands above the value. */
export function SettingRow({ name, action, children }: SettingRowProps) {
  const hasValue = children !== undefined
  return (
    <div className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2 lg:min-h-12 @md:grid-cols-[220px_minmax(0,1fr)_auto]">
      <span className={cn('text-muted', hasValue ? 'col-span-2 @md:col-span-1' : '@md:col-span-2')}>
        {name}
      </span>
      {hasValue && <span className="min-w-0 wrap-anywhere">{children}</span>}
      {Boolean(action) && <span className="flex justify-self-end @md:col-start-3">{action}</span>}
    </div>
  )
}
