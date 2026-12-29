import { useRef } from 'react'
import { metaQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { BackupSettings } from '@/features/backup'
import { MainCurrencySettings, RatesSettings } from '@/features/currencies'
import { ProfileSettings } from '@/features/profiles'
import { PwaSettings } from '@/features/pwa'
import { ThemeSettings } from '@/features/theme'
import { useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { ScrollArea } from '@/shared/ui/scroll-area'
// PROTOTYPE (receipt scanning): remove with `../prototype-scan`.
import { ScanSettingsPrototype } from '../prototype-scan/scan-settings-prototype'

export function SettingsPage() {
  const createdAt = useLiveQuery(metaQuery('created_at'))?.[0]?.value
  const openShortcuts = useCommandStore((state) => state.setShortcutsOpen)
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
              <ThemeSettings />
              <BackupSettings />
              <PwaSettings createdAt={createdAt} />
              {/* PROTOTYPE (receipt scanning): shows with `?variant=` in the address. */}
              <ScanSettingsPrototype />

              <SettingRow name="Keyboard shortcuts">
                <Button onClick={() => openShortcuts(true)}>
                  Show <KeyPill command="keyboard-shortcuts" />
                </Button>
              </SettingRow>

              {/* The sidebar has it at the desktop width. */}
              <div className="lg:hidden">
                <ProfileSettings />
              </div>
            </div>
          </section>
        </ScrollArea>
      </Pane>
    </Panes>
  )
}
