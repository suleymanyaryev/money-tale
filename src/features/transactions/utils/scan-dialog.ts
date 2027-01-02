import { withAdded } from '../logic/photo-files'
import { useScanDialog } from '../stores/scan-dialog'
import type { Top } from '../logic/top'

/** Opens the dialog where the photos of a scan are dropped or chosen. Nothing is scanned yet. */
export const openScanDialog = (top: Top) =>
  useScanDialog.setState({ open: { files: [], leftOut: 0, top } })

export const closeScanDialog = () => useScanDialog.setState({ open: undefined })

/** The pictures among them join those listed, but not a second time. Does nothing once the dialog is closed. */
export const addPhotos = (added: File[]) =>
  useScanDialog.setState(({ open }) => ({
    open: open && { ...open, ...withAdded(open.files, added) },
  }))

export const removePhoto = (at: number) =>
  useScanDialog.setState(({ open }) => ({
    open: open && { ...open, files: open.files.toSpliced(at, 1) },
  }))

/** A new field each time, so the same file can be chosen twice in a row. */
export function choosePhotos(onChosen: (files: File[]) => void) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.multiple = true
  // WebKit forgets a field that only a script holds, and then never says which file was chosen. So
  // it waits in the page.
  input.hidden = true
  document.body.append(input)
  input.addEventListener('change', () => {
    input.remove()
    onChosen([...input.files!])
  })
  input.addEventListener('cancel', () => input.remove())
  input.click()
}
