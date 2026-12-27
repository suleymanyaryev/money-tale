import { open } from '@tauri-apps/plugin-dialog'

/** The app may write into the chosen folder from then on, also after a restart. */
export const chooseFolder = () => open({ directory: true })
