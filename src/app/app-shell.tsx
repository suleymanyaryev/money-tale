import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo, useState, type ReactNode } from 'react'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useCommands, useShortcutListener, type Command } from '@/shared/commands/commands'
import { changeSetting, settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import {
  AutomaticBackupFailure,
  DueBackupReminder,
  RestoreBackup,
  useBackupCommands,
} from '@/features/backup'
import { useCategoriesCommands } from '@/features/categories'
import { useCurrenciesCommands } from '@/features/currencies'
import { useDebtsCommands } from '@/features/debts'
import { useItemsCommands } from '@/features/items'
import { useListsCommands } from '@/features/lists'
import { exitProfile, useProfilesCommands, useProfileName } from '@/features/profiles'
import { DesktopUpdateMessage, UpdatePrompt, usePwaCommands } from '@/features/pwa'
import { useReportsCommands } from '@/features/reports'
import { useThemeCommands } from '@/features/theme'
import {
  dropScans,
  forgetEntered,
  useAskBeforeLeaving,
  useTransactionsCommands,
} from '@/features/transactions'
import { useWalletsCommands } from '@/features/wallets'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { attempt } from '@/shared/undo/undo-actions'
import { UndoMessage } from '@/shared/undo/undo-message'
import { PhoneNav } from './phone-nav'
import { sections } from './sections'
import { ShortcutsDialog } from './shortcuts-dialog'
import { foldShortcut, Sidebar } from './sidebar'
import { useLeaveFieldBeforePage } from './use-leave-field-before-page'

const foldedKey = 'sidebar-folded'

const switchSidebar = () =>
  void attempt('Could not fold the sidebar', () =>
    changeSetting(foldedKey, (old) => (old === '1' ? '0' : '1')),
  )

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const openPath = useRouterState({ select: (state) => state.location.pathname })
  const folded = useLiveQuery(settingQuery(foldedKey))?.[0]?.value === '1'
  const [restores, setRestores] = useState(0)
  const profileName = useProfileName()

  // The data was replaced under the page, so what its fields hold and what was entered is of before.
  function startOver() {
    forgetEntered()
    dropScans()
    setRestores((count) => count + 1)
  }

  const commands = useMemo<Command[]>(
    () => [
      ...sections.map(({ to, title, shortcut }) => ({
        id: `go-${title.toLowerCase()}`,
        title: `Go to ${title}`,
        shortcut,
        group: 'Navigation',
        // A page that opens puts the keyboard in its entry pane; the open page has to be asked.
        // On a tab of Lists, the page is open and its tab stays.
        run: () =>
          to === openPath || openPath.startsWith(`${to}/`) ? moveToPane(1) : void navigate({ to }),
      })),
      {
        id: 'fold-sidebar',
        title: folded ? 'Unfold the sidebar' : 'Fold the sidebar',
        shortcut: foldShortcut,
        group: 'Navigation',
        run: switchSidebar,
      },
    ],
    [navigate, openPath, folded],
  )
  useCommands(commands)
  useThemeCommands()
  useProfilesCommands()
  usePaneCommands()
  useWalletsCommands()
  useDebtsCommands()
  useReportsCommands()
  useCategoriesCommands()
  useItemsCommands()
  useListsCommands()
  useTransactionsCommands()
  useAskBeforeLeaving()
  useCurrenciesCommands()
  useBackupCommands()
  usePwaCommands()
  useShortcutListener(openPath)
  useLeaveFieldBeforePage()

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-1">
      <Sidebar
        folded={folded}
        onFold={switchSidebar}
        profileName={profileName}
        onExit={exitProfile}
      />

      <div className="flex min-h-0 min-w-0 flex-col">
        <DueBackupReminder />
        <main key={restores} className="min-h-0 flex-1">
          {children}
        </main>
      </div>
      {/*
        The bottom messages stack, so none covers another. Undo comes first in the page, so it is
        the next Tab stop after the page, and shows lowest.
      */}
      <div className="fixed inset-x-4 bottom-18 z-30 mx-auto flex max-w-md flex-col-reverse lg:inset-x-auto lg:right-4 lg:bottom-4 lg:mx-0 lg:w-md">
        <UndoMessage />
        {isDesktopApp ? <DesktopUpdateMessage /> : <UpdatePrompt />}
        <AutomaticBackupFailure />
      </div>

      <div className="lg:hidden">
        <PhoneNav />
      </div>

      <RestoreBackup onRestored={startOver} />
      <CommandPalette />
      <ShortcutsDialog />
    </div>
  )
}
