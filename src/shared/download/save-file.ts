import { isDesktopApp } from '../desktop/is-desktop-app'
import { saveTextFile } from '../desktop/save-text-file'
import { downloadFile } from './download-file'

export async function saveFile(name: string, text: string, type: string) {
  if (isDesktopApp) {
    return saveTextFile(name, text)
  }
  downloadFile(name, text, type)
  // A browser does not tell whether the file was kept, so starting the download counts.
  return true
}
