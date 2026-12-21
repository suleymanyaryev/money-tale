import { create } from 'zustand'

/** The ids of the transactions entered in the add pane since the app started, in entering order. */
export const useBatch = create<{ ids: string[] }>(() => ({ ids: [] }))
