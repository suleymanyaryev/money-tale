// main.tsx loads this before any profile is open, so nothing reached from here may import the database.
export { usePwaCommands } from './commands'
export { DesktopUpdateMessage } from './components/desktop-update-message'
export { PwaSettings } from './components/pwa-settings'
export { UpdatePrompt } from './components/update-prompt'
export { checkForDesktopUpdateAtStart } from './utils/desktop-update'
export { requestPersistentStorage } from './utils/storage'
export { registerServiceWorker } from './utils/update'
