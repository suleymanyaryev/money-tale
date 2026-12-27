import { create } from 'zustand'

/**
 * The folder that the first failed automatic backup since the start could not write. It stays once
 * the message is closed, so that no second message comes.
 */
export const useAutomaticFailure = create<{ folder: string | undefined; closed: boolean }>(() => ({
  folder: undefined,
  closed: false,
}))
