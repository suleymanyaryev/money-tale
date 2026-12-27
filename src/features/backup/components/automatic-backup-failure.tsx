import { Button } from '@/shared/ui/button'
import { useAutomaticFailure } from '../stores/automatic-failure'

/**
 * A message of its own, so that it takes no Undo away. It stays until it is closed, as the backup
 * runs when nobody is at the app.
 */
export function AutomaticBackupFailure() {
  const { folder, closed } = useAutomaticFailure()
  if (folder === undefined || closed) {
    return null
  }
  return (
    <div
      role="status"
      className="mt-2 flex items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg"
    >
      <p className="min-w-0 flex-1 wrap-anywhere">
        The automatic backup failed. Could not write to {folder}.
      </p>
      <Button onClick={() => useAutomaticFailure.setState({ closed: true })}>Close</Button>
    </div>
  )
}
