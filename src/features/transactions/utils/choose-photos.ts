import { withAdded } from '../logic/photo-files'
import { useChosenPhotos } from '../stores/chosen-photos'
import type { Top } from '../logic/top'

/** Opens the dialog where the photos of a scan are dropped or chosen. Nothing is scanned yet. */
export const openScanDialog = (top: Top) =>
  useChosenPhotos.setState({ chosen: { files: [], leftOut: 0, top } })

export const closeScanDialog = () => useChosenPhotos.setState({ chosen: undefined })

/** The pictures among them join those listed. Does nothing once the dialog is closed. */
export const addPhotos = (added: File[]) =>
  useChosenPhotos.setState(({ chosen }) => ({
    chosen: chosen && { ...chosen, ...withAdded(chosen.files, added) },
  }))

export const removePhoto = (at: number) =>
  useChosenPhotos.setState(({ chosen }) => ({
    chosen: chosen && { ...chosen, files: chosen.files.toSpliced(at, 1) },
  }))

/** A new field each time, so the same file can be chosen twice in a row. */
export function choosePhotos() {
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
    addPhotos([...input.files!])
  })
  input.addEventListener('cancel', () => input.remove())
  input.click()
}
