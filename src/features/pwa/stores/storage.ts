import { create } from 'zustand'

/** Whether the browser promised not to clear the data by itself. */
export const useStorage = create<{ persisted: boolean | undefined }>(() => ({
  persisted: undefined,
}))
