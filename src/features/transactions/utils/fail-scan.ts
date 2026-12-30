import { startPaneOnceShown } from '@/shared/panes/pane-moves'
import { holdsAddPane, useScanQueue, type Scan } from '../stores/scan-queue'
import { focusWhenDrawn } from './focus-when-drawn'
import { hasAddPaneKeyboard } from './grid-selection'
import { putScan } from './scan-queue'

/** The add pane says it, and takes the keyboard, only when no other receipt holds the pane. */
export function failScan({ id, files, top }: Scan, reason: string) {
  if (!holdsAddPane(useScanQueue.getState(), id) && hasAddPaneKeyboard()) {
    startPaneOnceShown(2)
    focusWhenDrawn('failed-scan')
  }
  putScan({ id, files, top, state: 'failed', reason })
}
