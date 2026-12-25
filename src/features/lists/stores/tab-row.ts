import { create } from 'zustand'

interface TabRow {
  /**
   * The tab opened from the tab row, where the keyboard then stays. It is kept until the keyboard
   * goes into a list or another tab opens, because a pane may be started more than once.
   */
  opening: string | undefined
}

export const useTabRow = create<TabRow>(() => ({ opening: undefined }))
