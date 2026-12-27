import { open } from '@tauri-apps/plugin-dialog'

/** The app may write into the chosen folder from then on, also after a restart. */
export const chooseFolder = () =>
  // `recursive` gives the right to the folders inside too, such as one of a profile made later.
  open({ directory: true, recursive: true })
