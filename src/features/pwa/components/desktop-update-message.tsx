import { Button } from '@/shared/ui/button'
import { MessageBox } from '@/shared/ui/message-box'
import { downloadText } from '../logic/download-text'
import { useDesktopUpdate } from '../stores/desktop-update'
import { hideDesktopUpdate, installDesktopUpdate } from '../utils/desktop-update'

/** The desktop app's message of a newer version. It shows nothing for a check that failed. */
export function DesktopUpdateMessage() {
  const update = useDesktopUpdate()
  if (
    (update.status !== 'found' &&
      update.status !== 'installing' &&
      update.status !== 'install-failed') ||
    update.hidden
  ) {
    return null
  }
  if (update.status === 'installing') {
    const { version, share } = update
    return (
      <MessageBox role="status">
        <div className="grid min-w-0 flex-1 gap-2">
          <p>{downloadText(version, share)}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-edge">
            <div className="h-full bg-accent" style={{ width: `${(share ?? 0) * 100}%` }} />
          </div>
        </div>
      </MessageBox>
    )
  }
  const failed = update.status === 'install-failed'
  return (
    <MessageBox role="status" className="flex-wrap">
      <p className="min-w-40 flex-1">
        {failed ? 'The update could not be downloaded.' : `Money Tale ${update.version} is ready.`}
      </p>
      <Button onClick={hideDesktopUpdate}>{failed ? 'Close' : 'Later'}</Button>
      <Button primary onClick={() => void installDesktopUpdate()}>
        {failed ? 'Try again' : 'Install and restart'}
      </Button>
    </MessageBox>
  )
}
