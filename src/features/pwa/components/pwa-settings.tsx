import type { ReactNode } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { dateTimeText } from '@/shared/date/calendar-date'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { usePwa } from '../stores/pwa'
import { useStorage } from '../stores/storage'
import { requestPersistentStorage } from '../utils/storage'
import { PersistedStatus } from './persisted-status'
import { VersionRow } from './version-row'

interface PwaSettingsProps {
  /** A prop: nothing that `index.ts` reaches may read the database. */
  createdAt: string | undefined
  /** The last rows of the group, which belong to the app and not to this feature. */
  children?: ReactNode
}

export function PwaSettings({ createdAt, children }: PwaSettingsProps) {
  const persisted = useStorage((state) => state.persisted)
  const offlineReady = usePwa((state) => state.offlineReady)

  return (
    <SettingGroup title="App">
      <SettingRow name="Stored on this device since">
        {createdAt ? dateTimeText(createdAt) : ''}
      </SettingRow>
      {!isDesktopApp && (
        <>
          <SettingRow
            name="Protected from automatic clearing"
            action={
              persisted === false && (
                <Button onClick={() => void requestPersistentStorage()}>
                  Ask again <KeyPill command="ask-storage" />
                </Button>
              )
            }
          >
            <PersistedStatus persisted={persisted} />
          </SettingRow>
          <SettingRow name="Works offline">{offlineReady ? 'Yes' : 'Not yet'}</SettingRow>
        </>
      )}
      <VersionRow />
      {children}
    </SettingGroup>
  )
}
