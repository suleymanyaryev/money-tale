import { backupColumns, holdsNoData, latestVersion } from '@/db/backup'
import { attempt } from '@/shared/undo/undo-actions'
import { checkBackup } from '../logic/restore-check'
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

const openBackup = (file: File) =>
  attempt('Could not read the file', async () => {
    const app = { databaseVersion: latestVersion, columns: backupColumns }
    const check = checkBackup(await file.text(), app)
    const savesCopy = !(await holdsNoData())
    useRestore.setState({ waiting: { check, savesCopy } })
  })
