import { create } from 'zustand'

/** The parents of "What changed" that show their children, by the keys of their lines. */
export const useOpenParents = create<{ open: ReadonlySet<string> }>(() => ({ open: new Set() }))
