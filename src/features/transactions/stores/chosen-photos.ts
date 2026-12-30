import { create } from 'zustand'
import type { Top } from '../logic/top'

/** Several chosen files, while the user is asked whether they are one receipt. */
export const useChosenPhotos = create<{ chosen: { files: File[]; top: Top } | undefined }>(() => ({
  chosen: undefined,
}))
