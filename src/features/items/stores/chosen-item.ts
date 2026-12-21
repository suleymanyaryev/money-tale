import { create } from 'zustand'

interface ChosenItem {
  /** The id of the item shown in the pane. Nothing is shown while undefined. */
  chosen: string | undefined
}

export const useChosenItem = create<ChosenItem>(() => ({ chosen: undefined }))
