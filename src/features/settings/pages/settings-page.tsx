import { useRef, type ReactNode } from 'react'
import { metaQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { MainCurrencySettings, RatesSettings } from '@/features/currencies'
import { requestPersistentStorage, usePwa, useStorage } from '@/features/pwa'
import { themes, useThemeChoice, type Theme } from '@/features/theme'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'

const themeNames: Record<Theme, string> = { system: 'Follow system', light: 'Light', dark: 'Dark' }

export function SettingsPage() {
  const { theme, saving, choose } = useThemeChoice()
  const createdAt = useLiveQuery(metaQuery('created_at'))?.[0]?.value
  const persisted = useStorage((state) => state.persisted)
  const offlineReady = usePwa((state) => state.offlineReady)
  const groups = useCommandStore((state) => state.groups)
  const shortcuts = allCommands(groups).filter((command) => command.shortcut)
  const pageRef = useRef<HTMLElement>(null)

  return (
    <Panes entry={1}>
      {/* The page takes the keyboard itself, so Tab starts at its top and no setting is touched. */}
      <Pane start={() => pageRef.current?.focus()} className="h-full">
        <section
          ref={pageRef}
          aria-label="Settings"
          tabIndex={-1}
          className="h-full overflow-auto outline-none"
        >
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

            <Group title="Your data">
              <Row name="Stored on this device since">
                {createdAt &&
                  new Date(createdAt).toLocaleString('en-GB', {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  })}
              </Row>
              <Row name="Protected from automatic clearing">
                <PersistedStatus persisted={persisted} />
              </Row>
              {persisted === false && (
                <p className="text-sm text-muted">
                  Browsers usually agree after you install Money Tale or use it regularly.
                </p>
              )}
            </Group>

            <Group title="App">
              <Row name="Works offline">{offlineReady ? 'Yes' : 'Not yet'}</Row>
              <Row name="Version">{__APP_VERSION__}</Row>
            </Group>

            <Group title="Keyboard shortcuts">
              <p className="text-sm text-muted">
                <Kbd shortcut="prefix" /> is the prefix: press it, then one key. While it waits, the
                navigation shows what each key does.
              </p>
              <Row name="Open commands">
                <Kbd shortcut="mod+k" />
              </Row>
              {shortcuts.map(({ id, title, shortcut }) => (
                <Row key={id} name={title}>
                  <Kbd shortcut={shortcut!} />
                </Row>
              ))}
              <Row name="Choose the wallet above, in the list">
                <Kbd shortcut="arrowup" />
              </Row>
              <Row name="Choose the wallet below, in the list">
                <Kbd shortcut="arrowdown" />
              </Row>
              <Row name="Save the form">
                <Kbd shortcut="enter" />
              </Row>
            </Group>
          </div>
        </section>
      </Pane>
    </Panes>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid gap-2">{children}</div>
    </section>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-h-9 items-center gap-x-4 border-b border-edge pb-2 sm:grid-cols-[260px_minmax(0,1fr)]">
      <span className="text-muted">{name}</span>
      <span>{children}</span>
    </div>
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
      <Button onClick={() => void requestPersistentStorage()}>Ask again</Button>
    </span>
  )
}
