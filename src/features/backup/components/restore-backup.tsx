import { useRestore } from '../stores/restore'
import { answerPassword, cancelRestore, confirmRestore } from '../utils/answer-restore'
import { RestoreDialog } from './restore-dialog'

export function RestoreBackup({ onRestored }: { onRestored: () => void }) {
  const waiting = useRestore((state) => state.waiting)
  if (!waiting) {
    return null
  }
  const { check, savesCopy } = waiting
  return (
    <RestoreDialog
      check={check}
      savesCopy={savesCopy}
      onCancel={cancelRestore}
      onRestore={() => check?.ok && void confirmRestore(check.backup, onRestored)}
      onPassword={answerPassword}
    />
  )
}
