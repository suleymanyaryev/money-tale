import { useRef } from 'react'
import { metaQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { BackupSettings } from '@/features/backup'
import { MainCurrencySettings, RatesSettings } from '@/features/currencies'
import { requestPersistentStorage, usePwa, useStorage } from '@/features/pwa'
import { themes, useThemeChoice, type Theme } from '@/features/theme'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { dateTimeText } from '@/shared/date/calendar-date'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { ScrollArea } from '@/shared/ui/scroll-area'

const themeNames: Record<Theme, string> = { system: 'Follow system', light: 'Light', dark: 'Dark' }

export function SettingsPage() {
  const { theme, saving, choose } = useThemeChoice()
  const createdAt = useLiveQuery(metaQuery('created_at'))?.[0]?.value
  const persisted = useStorage((state) => state.persisted)
  const offlineReady = usePwa((state) => state.offlineReady)
  const groups = useCommandStore((state) => state.groups)
  // A command that a part of this page registers is also in the list of its feature.
  const byId = new Map(allCommands(groups).map((command) => [command.id, command]))
  const shortcuts = [...byId.values()].filter((command) => command.shortcut)
  const pageRef = useRef<HTMLElement>(null)

  return (
    <Panes entry={1}>
      {/* The page takes the keyboard itself, so Tab starts at its top and no setting is touched. */}
      <Pane start={() => pageRef.current?.focus()} className="h-full">
        <ScrollArea className="h-full">
          <section ref={pageRef} aria-label="Settings" tabIndex={-1} className="outline-none">
            <div className="grid max-w-2xl gap-8 p-5 lg:p-8">
              <h1 className="text-xl font-bold">Settings</h1>

              <MainCurrencySettings />
              <RatesSettings />

              <fieldset aria-busy={saving}>
                <legend className="mb-2 font-semibold">Theme</legend>
                <div className="flex flex-wrap gap-2">
                  {themes.map((option) => (
                    <label
                      key={option}
                      className="flex min-h-11 items-center gap-2 rounded-ui border border-field bg-surface px-3 has-checked:border-accent has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent lg:min-h-9"
                    >
                      <input
                        type="radio"
                        name="theme"
                        className="accent-(--color-action) outline-none"
                        checked={theme === option}
                        onChange={() => void choose(option)}
                      />
                      {themeNames[option]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <BackupSettings />

              <SettingGroup title="Your data">
                <SettingRow name="Stored on this device since">
                  {createdAt && dateTimeText(createdAt)}
                </SettingRow>
                {!isDesktopApp && (
                  <>
                    <SettingRow name="Protected from automatic clearing">
                      <PersistedStatus persisted={persisted} />
                    </SettingRow>
                    {persisted === false && (
                      <p className="text-sm text-muted">
                        Browsers usually agree after you install Money Tale or use it regularly.
                      </p>
                    )}
                  </>
                )}
              </SettingGroup>

              <SettingGroup title="App">
                {!isDesktopApp && (
                  <SettingRow name="Works offline">{offlineReady ? 'Yes' : 'Not yet'}</SettingRow>
                )}
                <SettingRow name="Version">{__APP_VERSION__}</SettingRow>
              </SettingGroup>

              <SettingGroup title="Keyboard shortcuts">
                <p className="text-sm text-muted">
                  <Kbd shortcut="prefix" /> is the prefix: press it, then one key. While it waits,
                  the navigation shows what each key does.
                </p>
                <SettingRow name="Open commands">
                  <Kbd shortcut="mod+k" />
                </SettingRow>
                {shortcuts.map(({ id, title, shortcut }) => (
                  <SettingRow key={id} name={title}>
                    <Kbd shortcut={shortcut!} />
                  </SettingRow>
                ))}
                <SettingRow name="Choose the wallet above, in the list">
                  <Kbd shortcut="arrowup" />
                </SettingRow>
                <SettingRow name="Choose the wallet below, in the list">
                  <Kbd shortcut="arrowdown" />
                </SettingRow>
                <SettingRow name="Save the form">
                  <Kbd shortcut="enter" />
                </SettingRow>
              </SettingGroup>
            </div>
          </section>
        </ScrollArea>
      </Pane>
    </Panes>
  )
}

function PersistedStatus({ persisted }: { persisted: boolean | undefined }) {
  if (persisted === undefined) {
    return 'Checking…'
  }
  if (persisted) {
    return <span className="text-good">Yes</span>
  }
  return (
    <span className="flex flex-wrap items-center gap-3">
      <span className="text-caution">No, the browser may clear it</span>
      <Button onClick={() => void requestPersistentStorage()}>
        Ask again <KeyPill command="ask-storage" />
      </Button>
    </span>
  )
}
