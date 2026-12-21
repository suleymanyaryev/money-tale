import { create } from 'zustand'

interface ChosenEntry {
  /** The id of the entry shown in the pane. Nothing is shown while undefined. */
  chosen: string | undefined
}

export const useChosenEntry = create<ChosenEntry>(() => ({ chosen: undefined }))
