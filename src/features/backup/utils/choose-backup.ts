import { backupColumns, holdsNoData, latestVersion } from '@/db/backup'
import { readProtectedBackup } from '@/shared/password/protected-backup'
import { attempt } from '@/shared/undo/undo-actions'
import { checkBackup, type CheckedBackup } from '../logic/restore-check'
import { useRestore } from '../stores/restore'

/** A new field each time, so the same file can be chosen twice in a row. */
export function chooseBackup() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  // WebKit forgets a field that only a script holds, and then never says which file was chosen. So
  // it waits in the page.
  input.hidden = true
  document.body.append(input)
  input.addEventListener('change', () => {
    input.remove()
    void openBackup(input.files![0]!)
  })
  input.addEventListener('cancel', () => input.remove())
  input.click()
}

export const checkText = (text: string) =>
  checkBackup(text, { databaseVersion: latestVersion, columns: backupColumns })

const openBackup = (file: File) =>
  attempt('Could not read the file', async () => {
    const text = await file.text()
    const found = readProtectedBackup(text)
    const savesCopy = !(await holdsNoData())
    if (typeof found === 'object') {
      useRestore.setState({ waiting: { protectedBackup: found, savesCopy } })
      return
    }
    const check: CheckedBackup = found ? { ok: false, refusal: found } : checkText(text)
    useRestore.setState({ waiting: { check, savesCopy } })
  })
