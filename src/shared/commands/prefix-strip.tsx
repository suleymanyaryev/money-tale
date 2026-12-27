import { Fragment, useId } from 'react'
import { cn } from '@/shared/lib/cn'
import { Kbd } from '@/shared/ui/kbd'
import type { Command } from './commands'
import { prefixKey, shortcutLabel } from './shortcut'

/** The keys that work after the prefix where the keyboard is, shown in the navigation while armed. */
export function PrefixStrip({ commands, className }: { commands: Command[]; className?: string }) {
  // The key of the list of all keys has the last line to itself.
  const keys = commands.filter(({ shortcut }) => shortcut !== 'prefix ?')

  return (
    <aside
      aria-label="Keys after the prefix"
      className={cn('rounded-xl border border-edge bg-tint px-2.5 py-2', className)}
    >
      <p className="mb-1.5 text-xs text-muted">{shortcutLabel('prefix')}, then</p>
      {keys.length === 0 ? (
        <p className="text-[13px] text-muted">No actions on this page</p>
      ) : (
        <div className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-2.5 text-[13px]">
          <Keys title="This pane" commands={keys.filter(({ panes }) => panes)} />
          <Keys title="This page" commands={keys.filter(({ panes }) => !panes)} />
        </div>
      )}
      <p className="mt-2.5 text-xs text-muted [&_kbd]:text-ink">
        <Kbd shortcut="?" /> all keys
      </p>
    </aside>
  )
}

function Keys({ title, commands }: { title: string; commands: Command[] }) {
  const titleId = useId()
  if (commands.length === 0) {
    return null
  }
  return (
    <div role="group" aria-labelledby={titleId} className="col-span-2 grid grid-cols-subgrid">
      <p id={titleId} className="col-span-2 mb-1 text-xs font-semibold text-muted">
        {title}
      </p>
      <dl className="col-span-2 grid grid-cols-subgrid items-center gap-y-1.5">
        {commands.map(({ id, title, shortcut }) => (
          <Fragment key={id}>
            <dt>
              <Kbd shortcut={prefixKey(shortcut!)!} />
            </dt>
            <dd>{title}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  )
}
