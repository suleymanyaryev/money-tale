import { Fragment } from 'react'
import { cn } from '@/shared/lib/cn'
import { Kbd } from '@/shared/ui/kbd'
import type { Command } from './commands'
import { prefixKey, shortcutLabel } from './shortcut'

/** The keys that work after the prefix on the open page, shown in the navigation while armed. */
export function PrefixStrip({ commands, className }: { commands: Command[]; className?: string }) {
  return (
    <aside
      aria-label="Keys after the prefix"
      className={cn('rounded-xl border border-edge bg-tint px-2.5 py-2', className)}
    >
      <p className="mb-1.5 text-xs text-muted">{shortcutLabel('prefix')}, then</p>
      {commands.length === 0 ? (
        <p className="text-[13px] text-muted">No actions on this page</p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-1.5 text-[13px]">
          {commands.map(({ id, title, shortcut }) => (
            <Fragment key={id}>
              <dt>
                <Kbd shortcut={prefixKey(shortcut!)!} />
              </dt>
              <dd>{title}</dd>
            </Fragment>
          ))}
        </dl>
      )}
    </aside>
  )
}
