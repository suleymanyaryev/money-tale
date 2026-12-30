import type { ListedCommand } from '@/shared/commands/commands'

/** Registered by the component that has the button. */
export const acceptKey: ListedCommand = {
  id: 'accept-scan',
  title: 'Accept the scan',
  shortcut: 'mod+enter',
  group: 'Add pane',
  shortcutPage: '/',
}
export const discardKey: ListedCommand = { id: 'discard-scan', title: 'Discard the scan' }
export const stopScanKey: ListedCommand = {
  id: 'stop-scan',
  title: 'Scan: stop',
  shortcut: 'prefix z',
  group: 'Transactions',
  shortcutPage: '/',
  panes: ['add', 'photo'],
}
export const scanAgainKey: ListedCommand = {
  id: 'scan-again',
  title: 'Failed scan: scan again',
  shortcut: 'prefix g',
  group: 'Transactions',
  shortcutPage: '/',
  panes: ['add', 'photo'],
}
export const zoomInKey: ListedCommand = {
  id: 'zoom-in',
  title: 'Photo: zoom in',
  shortcut: 'prefix +',
  group: 'Transactions',
  shortcutPage: '/',
  panes: ['photo'],
}
export const zoomOutKey: ListedCommand = {
  id: 'zoom-out',
  title: 'Photo: zoom out',
  shortcut: 'prefix -',
  group: 'Transactions',
  shortcutPage: '/',
  panes: ['photo'],
}
