import { create } from 'zustand'

interface TabRow {
  /** The tab being opened from the tab row, where the keyboard then stays. */
  opening: string | undefined
}

export const useTabRow = create<TabRow>(() => ({ opening: undefined }))
