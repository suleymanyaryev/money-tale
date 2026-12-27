import { Link, useRouterState } from '@tanstack/react-router'
import { Keyboard, LogOut, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { prefixCommands, useCommandStore } from '@/shared/commands/commands'
import { PrefixStrip } from '@/shared/commands/prefix-strip'
import { cn } from '@/shared/lib/cn'
import { paneCommands } from '@/shared/panes/pane-commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { Kbd } from '@/shared/ui/kbd'
import { Logo } from '@/shared/ui/logo'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { KeyBadge } from './key-badge'
import { sections } from './sections'

export const foldShortcut = 'prefix b'

interface SidebarProps {
  folded: boolean
  onFold: () => void
  /** Of the open profile. */
  profileName: string
  onExit: () => void
}

export function Sidebar({ folded, onFold, profileName, onExit }: SidebarProps) {
  const openPalette = useCommandStore((state) => state.setPaletteOpen)
  const armed = useCommandStore((state) => state.armed)
  const groups = useCommandStore((state) => state.groups)
  const activePane = usePaneStore((state) => state.activeName)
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

  const strip = armed && (
    <PrefixStrip
      commands={prefixCommands(groups, openPath, activePane).filter(
        // The page letters, the fold button and the pane numbers have their own hints.
        (command) =>
          command.shortcut !== foldShortcut &&
          sections.every((section) => section.shortcut !== command.shortcut) &&
          !paneCommands.includes(command),
      )}
      // The pointer is level with "Go by key".
      className={
        folded
          ? 'absolute bottom-21.25 left-full z-30 ml-2.5 w-56 bg-surface shadow-lg before:absolute before:bottom-5.75 before:-left-[7px] before:size-3 before:rotate-45 before:border-b before:border-l before:border-edge before:bg-surface'
          : undefined
      }
    />
  )

  return (
    <nav aria-label="Main" className="relative hidden min-h-0 lg:block">
      <ScrollArea
        className={cn('h-full border-r border-edge', folded ? 'w-13' : 'w-51')}
        contentClassName={cn(
          'flex min-h-full flex-col gap-4 py-3.5',
          folded ? 'items-center' : 'px-2.5',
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
        {!folded && strip}
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)] gap-px">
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
          <hr className="my-1.5 border-edge" />
          <button
            type="button"
            // Also unfolded, where a long name is cut off.
            title={`Exit ${profileName}`}
            onClick={onExit}
            className={cn(row, 'min-w-0 text-left hover:bg-tint')}
          >
            <LogOut size={16} aria-hidden className="shrink-0" />
            <span className={folded ? 'sr-only' : 'flex-1 truncate'}>
              Exit <b>{profileName}</b>
            </span>
          </button>
        </div>
      </ScrollArea>
      {/* Outside the scroll area, which would clip it. */}
      {folded && strip}
    </nav>
  )
}
