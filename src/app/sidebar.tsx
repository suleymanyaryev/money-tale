import { Link, useRouterState } from '@tanstack/react-router'
import { Keyboard, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { prefixCommands, useCommandStore } from '@/shared/commands/commands'
import { PrefixStrip } from '@/shared/commands/prefix-strip'
import { cn } from '@/shared/lib/cn'
import { paneCommands } from '@/shared/panes/pane-commands'
import { Kbd } from '@/shared/ui/kbd'
import { Logo } from '@/shared/ui/logo'
import { KeyBadge } from './key-badge'
import { sections } from './sections'

export const foldShortcut = 'prefix b'

export function Sidebar({ folded, onFold }: { folded: boolean; onFold: () => void }) {
  const openPalette = useCommandStore((state) => state.setPaletteOpen)
  const armed = useCommandStore((state) => state.armed)
  const groups = useCommandStore((state) => state.groups)
  const openPath = useRouterState({ select: (state) => state.location.pathname })
  const FoldIcon = folded ? PanelLeftOpen : PanelLeftClose
  const KeyHint = folded ? KeyBadge : Kbd
  const foldLabel = folded ? 'Unfold sidebar' : 'Fold sidebar'
  const row = cn(
    'relative flex h-8.5 items-center rounded-ui',
    folded ? 'w-8.5 justify-center' : 'gap-2.5 px-2',
  )
  // In muted text, and on the accent, a key cap is too faint to read.
  const mutedRow = cn(row, 'text-muted [&_kbd]:text-ink')
  // Folded, the label is still the accessible name.
  const label = folded ? 'sr-only' : 'flex-1'

  return (
    <nav aria-label="Main" className="relative hidden min-h-0 lg:block">
      <div
        className={cn(
          'flex h-full flex-col gap-4 overflow-auto border-r border-edge py-3.5',
          folded ? 'w-13 items-center' : 'w-51 px-2.5',
        )}
      >
        <Logo markOnly={folded} />
        <ul className="grid gap-px">
          {sections.map(({ to, title, icon: Icon, shortcut, exact }) => (
            <li key={to}>
              <Link
                to={to}
                title={folded ? title : undefined}
                activeOptions={{ exact: exact ?? true, includeSearch: false }}
                className={cn(
                  row,
                  'hover:bg-tint aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent aria-[current=page]:[&_kbd]:opacity-100',
                )}
              >
                <Icon size={16} aria-hidden />
                <span className={label}>{title}</span>
                {armed && <KeyHint shortcut={shortcut} />}
              </Link>
            </li>
          ))}
        </ul>
        {armed && (
          <PrefixStrip
            commands={prefixCommands(groups, openPath).filter(
              // The page letters, the fold button and the pane numbers have their own hints.
              (command) =>
                command.shortcut !== foldShortcut &&
                sections.every((section) => section.shortcut !== command.shortcut) &&
                !paneCommands.includes(command),
            )}
            // Placed by the nav: a scrolling bar that is `relative` itself would clip it. The pointer
            // is level with "Go by key".
            className={
              folded
                ? 'absolute bottom-9 left-full z-30 ml-2.5 w-56 bg-surface shadow-lg before:absolute before:bottom-5.75 before:-left-[7px] before:size-3 before:rotate-45 before:border-b before:border-l before:border-edge before:bg-surface'
                : undefined
            }
          />
        )}
        <div className="mt-auto grid gap-px">
          <button
            type="button"
            title={folded ? foldLabel : undefined}
            onClick={onFold}
            className={cn(mutedRow, 'text-left hover:bg-tint')}
          >
            <FoldIcon size={16} aria-hidden />
            <span className={label}>{foldLabel}</span>
            {armed && <KeyHint shortcut={foldShortcut} />}
          </button>
          <p title={folded ? 'Go by key' : undefined} className={mutedRow}>
            <Keyboard size={16} aria-hidden />
            <span className={label}>Go by key</span>
            {!folded && <Kbd shortcut="prefix" />}
          </p>
          <button
            type="button"
            title={folded ? 'Commands' : undefined}
            onClick={() => openPalette(true)}
            className={cn(mutedRow, 'text-left hover:bg-tint')}
          >
            <Search size={16} aria-hidden />
            <span className={label}>Commands</span>
            {!folded && <Kbd shortcut="mod+k" />}
          </button>
        </div>
      </div>
    </nav>
  )
}
