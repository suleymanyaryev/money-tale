import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { Keyboard, Search } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { CommandPalette } from '@/shared/commands/command-palette'
import {
  prefixCommands,
  useCommands,
  useCommandStore,
  useShortcutListener,
  type Command,
} from '@/shared/commands/commands'
import { PrefixStrip } from '@/shared/commands/prefix-strip'
import { useCategoryCommands } from '@/features/categories'
import { useDebtsCommands } from '@/features/debts'
import { useItemCommands } from '@/features/items'
import { useListsCommands } from '@/features/lists'
import { UpdatePrompt } from '@/features/pwa'
import { saveTheme, ThemeError, useApplyTheme } from '@/features/theme'
import { useTransactionsCommands } from '@/features/transactions'
import { useWalletCommands } from '@/features/wallets'
import { paneCommands, usePaneCommands } from '@/shared/panes/pane-commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { Kbd } from '@/shared/ui/kbd'
import { Logo } from '@/shared/ui/logo'
import { UndoMessage } from '@/shared/undo/undo-message'
import { sections } from './sections'

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const openPalette = useCommandStore((state) => state.setPaletteOpen)
  const armed = useCommandStore((state) => state.armed)
  const groups = useCommandStore((state) => state.groups)
  const openPath = useRouterState({ select: (state) => state.location.pathname })

  const commands = useMemo<Command[]>(
    () => [
      ...sections.map(({ to, title, shortcut }) => ({
        id: `go-${title.toLowerCase()}`,
        title: `Go to ${title}`,
        shortcut,
        // A page that opens puts the keyboard in its entry pane; the open page has to be asked.
        // On a tab of Lists, the page is open and its tab stays.
        run: () =>
          to === openPath || openPath.startsWith(`${to}/`) ? moveToPane(1) : void navigate({ to }),
      })),
      { id: 'theme-light', title: 'Use light theme', run: () => void saveTheme('light') },
      { id: 'theme-dark', title: 'Use dark theme', run: () => void saveTheme('dark') },
      { id: 'theme-system', title: 'Follow system theme', run: () => void saveTheme('system') },
    ],
    [navigate, openPath],
  )
  useCommands(commands)
  usePaneCommands()
  useWalletCommands()
  useDebtsCommands()
  useCategoryCommands()
  useItemCommands()
  useListsCommands()
  useTransactionsCommands()
  useShortcutListener(openPath)
  useApplyTheme()

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[204px_minmax(0,1fr)] lg:grid-rows-1">
      <nav
        aria-label="Main"
        className="hidden flex-col gap-4 overflow-auto border-r border-edge px-2.5 py-3.5 lg:flex"
      >
        <Logo />
        <ul className="grid gap-px">
          {sections.map(({ to, title, icon: Icon, shortcut, exact }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: exact ?? true }}
                className="flex h-8.5 items-center gap-2.5 rounded-ui px-2 hover:bg-tint aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
              >
                <Icon size={16} aria-hidden />
                <span className="flex-1">{title}</span>
                {armed && <Kbd shortcut={shortcut} />}
              </Link>
            </li>
          ))}
        </ul>
        {armed && (
          <PrefixStrip
            commands={prefixCommands(groups, openPath).filter(
              // The page letters and the pane numbers have their own hints.
              (command) =>
                sections.every((section) => section.shortcut !== command.shortcut) &&
                !paneCommands.includes(command),
            )}
          />
        )}
        <div className="mt-auto grid gap-px">
          <p className="flex h-8.5 items-center gap-2.5 px-2 text-muted">
            <Keyboard size={16} aria-hidden />
            <span className="flex-1">Go by key</span>
            <Kbd shortcut="prefix" />
          </p>
          <button
            type="button"
            onClick={() => openPalette(true)}
            className="flex h-8.5 items-center gap-2.5 rounded-ui px-2 text-left text-muted hover:bg-tint"
          >
            <Search size={16} aria-hidden />
            <span className="flex-1">Commands</span>
            <Kbd shortcut="mod+k" />
          </button>
        </div>
      </nav>

      <main className="min-h-0 min-w-0">{children}</main>
      {/*
        The bottom messages stack, so none covers another. Undo comes first in the page, so it is
        the next Tab stop after the page, and shows lowest.
      */}
      <div className="fixed inset-x-4 bottom-18 z-30 mx-auto flex max-w-md flex-col-reverse lg:inset-x-auto lg:right-4 lg:bottom-4 lg:mx-0 lg:w-md">
        <UndoMessage />
        <UpdatePrompt />
      </div>

      <nav
        aria-label="Main"
        className="grid auto-cols-[minmax(auto,1fr)] grid-flow-col border-t border-edge pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {sections.map(({ to, title, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: exact ?? true }}
            className="grid h-13 content-center justify-items-center gap-1 px-0.5 text-[10px] sm:text-xs aria-[current=page]:font-bold aria-[current=page]:shadow-[inset_0_3px_var(--color-action)]"
          >
            <Icon size={18} aria-hidden />
            {title}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => openPalette(true)}
          className="grid h-13 content-center justify-items-center gap-1 px-0.5 text-[10px] sm:text-xs"
        >
          <Search size={18} aria-hidden />
          Commands
        </button>
      </nav>

      <ThemeError />
      <CommandPalette />
    </div>
  )
}
