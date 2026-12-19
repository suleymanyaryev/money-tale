import { create } from 'zustand'

/** Whether the last chosen theme could not be saved. Shown by ThemeError. */
export const useThemeError = create<{ failed: boolean }>(() => ({ failed: false }))
