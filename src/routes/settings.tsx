import { createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { allCommands, useCommandStore } from '@/commands/commands'
import { Button } from '@/components/button'
import { Kbd } from '@/components/kbd'
import { metaQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { requestPersistentStorage, useStorage } from '@/pwa/storage'
import { usePwa } from '@/pwa/update'
import { themes, type Theme } from '@/theme/theme'
import { saveTheme, useTheme } from '@/theme/use-theme'

export const Route = createFileRoute('/settings')({ component: Settings })

const themeNames: Record<Theme, string> = { system: 'Follow system', light: 'Light', dark: 'Dark' }

function Settings() {
  const saved = useTheme()
  // Shows the choice at once, until the database reports a change.
  const [chosen, setChosen] = useState<{ theme: Theme; replaces: Theme | undefined }>()
  const saving = chosen !== undefined && chosen.replaces === saved
  const theme = saving ? chosen.theme : saved
  const createdAt = useLiveQuery(metaQuery('created_at'))?.[0]?.value
  const persisted = useStorage((state) => state.persisted)
  const offlineReady = usePwa((state) => state.offlineReady)
  const groups = useCommandStore((state) => state.groups)
  const shortcuts = allCommands(groups).filter((command) => command.shortcut)

  return (
    <div className="h-full overflow-auto">
      <div className="grid max-w-2xl gap-8 p-5 lg:p-8">
        <h1 className="text-xl font-bold">Settings</h1>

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
                  onChange={() => {
                    setChosen({ theme: option, replaces: saved })
                    void saveTheme(option)
                  }}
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
          <Row name="Open commands">
            <Kbd shortcut="mod+k" />
          </Row>
          {shortcuts.map(({ id, title, shortcut }) => (
            <Row key={id} name={title}>
              <Kbd shortcut={shortcut!} />
            </Row>
          ))}
        </Group>
      </div>
    </div>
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
  if (persisted === undefined) return 'Checking…'
  if (persisted) return <span className="text-good">Yes</span>
  return (
    <span className="flex flex-wrap items-center gap-3">
      <span className="text-caution">No, the browser may clear it</span>
      <Button onClick={() => void requestPersistentStorage()}>Ask again</Button>
    </span>
  )
}
