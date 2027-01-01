import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { downloadText } from '../logic/download-text'
import { useDesktopUpdate, type DesktopUpdate } from '../stores/desktop-update'
import { checkForDesktopUpdate, installDesktopUpdate, updatesItself } from '../utils/desktop-update'

function stateText(update: DesktopUpdate) {
  switch (update.status) {
    case 'unchecked': {
      return ''
    }
    case 'checking': {
      return 'Checking for updates…'
    }
    case 'current': {
      return 'Up to date.'
    }
    case 'check-failed': {
      return 'Could not check for updates.'
    }
    case 'found': {
      return `Version ${update.version} is ready.`
    }
    case 'installing': {
      return downloadText(update.version, update.share)
    }
    case 'install-failed': {
      return 'The update could not be downloaded.'
    }
  }
}

/** The version, and in the desktop app whether a newer one is there, with the way to get it. */
export function VersionRow() {
  const update = useDesktopUpdate()
  if (!updatesItself()) {
    return <SettingRow name="Version">{__APP_VERSION__}</SettingRow>
  }
  const isFound = update.status === 'found' || update.status === 'install-failed'
  return (
    <SettingRow
      name="Version"
      action={
        update.status !== 'installing' &&
        (isFound ? (
          <Button primary onClick={() => void installDesktopUpdate()}>
            {update.status === 'found' ? 'Install and restart' : 'Try again'}
          </Button>
        ) : (
          <Button busy={update.status === 'checking'} onClick={() => void checkForDesktopUpdate()}>
            Check for updates
          </Button>
        ))
      }
    >
      {__APP_VERSION__}
      <span role="status" className="block text-sm text-muted">
        {stateText(update)}
      </span>
    </SettingRow>
  )
}
