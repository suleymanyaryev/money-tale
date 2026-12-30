import { inNameOrder } from '../logic/photo-files'
import { useChosenPhotos } from '../stores/chosen-photos'
import type { Top } from '../logic/top'
import { scanReceipts } from './run-scan'

/** One file is scanned at once. With several, a dialog asks whether they are one receipt. */
export function choosePhotos(top: Top) {
  openChooser((files) => {
    if (files.length > 1) {
      useChosenPhotos.setState({ chosen: { files: inNameOrder(files), top } })
    } else {
      void scanReceipts([files], top)
    }
  })
}

/** A new field each time, so the same file can be chosen twice in a row. */
function openChooser(onChosen: (files: File[]) => void) {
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
