import { dateTimeText } from '@/shared/date/calendar-date'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { usePwa } from '../stores/pwa'
import { useStorage } from '../stores/storage'
import { PersistedStatus } from './persisted-status'

/** `createdAt` is a prop: nothing that `index.ts` reaches may read the database. */
export function PwaSettings({ createdAt }: { createdAt: string | undefined }) {
  const persisted = useStorage((state) => state.persisted)
  const offlineReady = usePwa((state) => state.offlineReady)

  return (
    <>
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
    </>
  )
}
